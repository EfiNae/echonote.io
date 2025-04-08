
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { fetchChatNotes } from '@/services/brainstormingService';
import { fetchChatMetaSummaries } from '@/services/metaSummaryService';
import { ChatMessage } from './types';

export const useAIResponse = (chatId?: string) => {
  // Get AI response from our edge function
  const getAIResponse = async (
    userMessage: string, 
    messages: ChatMessage[],
    isFirstMessage: boolean,
    onChunkReceived?: (chunk: string) => void
  ): Promise<string> => {
    try {
      console.log(`Getting AI response for message with ${userMessage.length} characters`);
      console.log(`Chat ID: ${chatId || 'none'}, isFirstMessage: ${isFirstMessage}`);
      
      // Collect all previous messages to provide context (excluding hidden system messages)
      const contextMessages = messages
        .filter(msg => !msg.isHidden)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));
      
      // Add the new user message
      contextMessages.push({ role: 'user', content: userMessage });
      
      console.log(`Calling AI with ${contextMessages.length} context messages`);
      
      // Get note IDs for the current chat if we have a chatId
      let noteIds: string[] = [];
      let metaSummaryIds: string[] = [];
      
      if (chatId) {
        try {
          // Get attached notes
          console.log(`Fetching notes for chat ${chatId}`);
          const notes = await fetchChatNotes(chatId);
          noteIds = notes.map(note => note.id);
          console.log(`Found ${noteIds.length} attached notes for chat ${chatId}`);
          
          // Get attached meta-summaries
          console.log(`Fetching meta-summaries for chat ${chatId}`);
          const metaSummaries = await fetchChatMetaSummaries(chatId);
          metaSummaryIds = metaSummaries.map(ms => ms.id);
          console.log(`Found ${metaSummaryIds.length} attached meta-summaries for chat ${chatId}`);
          console.log("Meta summary IDs:", metaSummaryIds);
          
          if (metaSummaries.length > 0) {
            console.log("Meta summaries found:", metaSummaries.map(ms => ({
              id: ms.id,
              title: ms.title,
              contentPreview: ms.content.substring(0, 50) + '...'
            })));
          }
        } catch (error) {
          console.error('Error fetching attachments for chat:', error);
        }
      }
      
      // Check if this chat has already received the full context
      // We'll use sessionStorage to track this on a per-chat basis
      const sessionKey = `chat-${chatId}-context-sent`;
      let contextAlreadySent = sessionStorage.getItem(sessionKey) === 'true';
      
      // For meta-summaries, we want to always send them (they may have been added after the chat started)
      // So if we have meta-summaries, we'll ignore the contextAlreadySent flag
      if (metaSummaryIds.length > 0) {
        console.log("Meta-summaries found, forcing context to be sent");
        contextAlreadySent = false;
      }
      
      console.log(
        `Context info - chatId: ${chatId}, ` +
        `isFirstMessage: ${isFirstMessage}, ` + 
        `contextAlreadySent: ${contextAlreadySent}, ` +
        `metaSummaryIds: ${metaSummaryIds.length}`
      );
      
      // Determine if we should use streaming based on the presence of the callback
      const useStreaming = !!onChunkReceived;
      
      if (useStreaming) {
        // Use streaming API
        console.log('Using streaming response mode');
        return await handleStreamingResponse({
          messages: contextMessages,
          chatId,
          noteIds,
          metaSummaryIds,
          isFirstMessage,
          contextAlreadySent,
          onChunkReceived,
          sessionKey
        });
      } else {
        // Use non-streaming API
        console.log('Using standard (non-streaming) response mode');
        
        // Call our edge function with chatId, noteIds, and metaSummaryIds
        console.log('Invoking chat-completion edge function');
        const startTime = Date.now();
        
        try {
          const { data, error } = await supabase.functions.invoke('chat-completion', {
            body: { 
              messages: contextMessages,
              chatId: chatId,
              noteIds: noteIds,
              metaSummaryIds: metaSummaryIds,
              isFirstMessage: isFirstMessage,
              contextAlreadySent: contextAlreadySent,
              stream: false
            }
          });
          
          const endTime = Date.now();
          console.log(`Edge function call completed in ${endTime - startTime}ms`);
          console.log('Edge function response:', data); // Log the full response for debugging
          
          // If this was the first successful message with notes or meta-summaries, mark context as sent
          if (!contextAlreadySent && !error && (noteIds.length > 0 || metaSummaryIds.length > 0)) {
            sessionStorage.setItem(sessionKey, 'true');
            console.log(`Marked full context as sent for chat ${chatId}`);
          }
          
          if (error) {
            console.error('Error calling chat-completion:', error);
            // More detailed error logging
            console.error('Error details:', JSON.stringify(error));
            
            toast({
              title: 'Error',
              description: 'Failed to get AI response. Please try again.',
              variant: 'destructive',
            });
            return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
          }
          
          if (!data || !data.response) {
            console.error('Invalid response format from AI assistant:', data);
            toast({
              title: 'Error',
              description: 'Received invalid response format. Please try again.',
              variant: 'destructive',
            });
            return "I'm sorry, I received an invalid response format. Let's continue our discussion.";
          }
          
          console.log(`Received AI response with ${data.response.length} characters`);
          return data.response;
        } catch (invokeError) {
          console.error('Error invoking chat-completion function:', invokeError);
          console.error('Error details:', JSON.stringify(invokeError, null, 2));
          
          // More specific error message based on the error type
          let errorMessage = "I'm sorry, I couldn't process your request right now.";
          
          if (invokeError.message && invokeError.message.includes('Failed to fetch')) {
            errorMessage = "I'm having trouble connecting to the AI service. Please check your internet connection and try again.";
          }
          
          toast({
            title: 'Error',
            description: 'Failed to connect to AI service. Please try again.',
            variant: 'destructive',
          });
          
          return errorMessage;
        }
      }
    } catch (error) {
      console.error('Error getting AI response:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      toast({
        title: 'Error',
        description: 'Failed to get AI response. Please try again.',
        variant: 'destructive',
      });
      return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
    }
  };
  
  // Handle streaming response
  const handleStreamingResponse = async ({
    messages,
    chatId,
    noteIds,
    metaSummaryIds,
    isFirstMessage,
    contextAlreadySent,
    onChunkReceived,
    sessionKey
  }: {
    messages: any[];
    chatId?: string;
    noteIds: string[];
    metaSummaryIds: string[];
    isFirstMessage: boolean;
    contextAlreadySent: boolean;
    onChunkReceived: (chunk: string) => void;
    sessionKey: string;
  }): Promise<string> => {
    const startTime = Date.now();
    console.log('Invoking chat-completion edge function with streaming enabled');
    
    // Maximum retry attempts
    const MAX_RETRIES = 2;
    let retryCount = 0;
    let fullResponse = '';
    let isComplete = false;
    
    while (retryCount <= MAX_RETRIES && !isComplete) {
      try {
        if (retryCount > 0) {
          console.log(`Retry attempt ${retryCount} for streaming...`);
          onChunkReceived('\n\n[Reconnecting...]');
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        // Call our edge function with streaming enabled
        const response = await supabase.functions.invoke('chat-completion', {
          body: JSON.stringify({ 
            messages,
            chatId,
            noteIds,
            metaSummaryIds,
            isFirstMessage,
            contextAlreadySent,
            stream: true
          })
        });
        
        // Convert the response to a ReadableStream
        if (!response.data) {
          throw new Error('No stream data received from edge function');
        }
        
        // Process the event stream from the edge function
        const processEvents = (text: string) => {
          try {
            // Skip empty lines
            if (!text || text.trim() === '') return;
            
            // Skip [DONE] marker
            if (text === '[DONE]') {
              console.log('Stream completed with [DONE] marker');
              isComplete = true;
              return;
            }
            
            // Parse the JSON data
            const data = JSON.parse(text);
            
            // Handle different event types
            switch (data.type) {
              case 'chunk':
                if (data.content) {
                  fullResponse += data.content;
                  onChunkReceived(data.content);
                }
                break;
                
              case 'error':
                console.error('Stream error event:', data.message);
                if (retryCount < MAX_RETRIES) {
                  throw new Error(data.message); // This will trigger a retry
                } else {
                  onChunkReceived(`\n\n[Error: ${data.message}]`);
                  isComplete = true;
                }
                break;
                
              case 'complete':
                console.log('Stream complete event received');
                isComplete = true;
                break;
                
              default:
                console.log('Unknown event type:', data.type);
            }
          } catch (parseError) {
            console.error('Error parsing stream data:', parseError, 'Raw text:', text);
            if (retryCount < MAX_RETRIES) {
              throw parseError; // This will trigger a retry
            }
          }
        };
        
        // Process the response as stream
        const lines = (response.data as string).split('\n\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            processEvents(line.substring(6));
          }
        }
        
        // If we get here and isComplete is still false, it means the stream ended unexpectedly
        if (!isComplete) {
          if (retryCount < MAX_RETRIES) {
            retryCount++;
            console.log(`Stream ended unexpectedly, retrying (${retryCount}/${MAX_RETRIES})...`);
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // Backoff
            continue;
          } else {
            console.error('Stream ended unexpectedly and all retries failed');
            onChunkReceived('\n\n[Connection lost. Please try your question again.]');
            fullResponse += '\n\n[Connection lost. Please try your question again.]';
            isComplete = true;
          }
        } else {
          // If this was the first successful message with notes or meta-summaries, mark context as sent
          if (!contextAlreadySent && (noteIds.length > 0 || metaSummaryIds.length > 0)) {
            sessionStorage.setItem(sessionKey, 'true');
            console.log(`Marked full context as sent for chat ${chatId}`);
          }
        }
        
      } catch (error) {
        console.error(`Streaming error (attempt ${retryCount + 1}/${MAX_RETRIES + 1}):`, error);
        
        if (retryCount < MAX_RETRIES) {
          retryCount++;
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // Backoff
        } else {
          // All retries failed
          console.error('All streaming attempts failed');
          onChunkReceived('\n\n[Unable to complete the response. Please try again later.]');
          fullResponse += '\n\n[Unable to complete the response. Please try again later.]';
          
          toast({
            title: 'Connection Error',
            description: 'Failed to complete the AI response. Please try again.',
            variant: 'destructive',
          });
          
          isComplete = true;
        }
      }
    }
    
    const endTime = Date.now();
    console.log(`Streaming completed in ${endTime - startTime}ms`);
    
    return fullResponse;
  };
  
  return { getAIResponse };
};
