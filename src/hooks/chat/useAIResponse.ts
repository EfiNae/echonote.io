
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
    onStream?: (chunk: string) => void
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
      
      const isStreaming = !!onStream;
      
      // If streaming is enabled, use a different approach
      if (isStreaming) {
        try {
          const startTime = Date.now();
          console.log('Fetching streaming response directly from edge function');
          
          // Use direct fetch to get streaming response from edge function
          const response = await fetch(`${supabase.functions.url}/chat-completion`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${supabase.auth.getSession().then(({ data }) => data.session?.access_token || '')}`
            },
            body: JSON.stringify({
              messages: contextMessages,
              chatId: chatId,
              noteIds: noteIds,
              metaSummaryIds: metaSummaryIds,
              isFirstMessage: isFirstMessage,
              contextAlreadySent: contextAlreadySent,
              stream: true
            })
          });
          
          if (!response.ok) {
            console.error('Error fetching streaming response:', response.status, response.statusText);
            const errorText = await response.text();
            console.error('Error details:', errorText);
            throw new Error(`Failed to fetch streaming response: ${response.status} ${response.statusText}`);
          }
          
          if (!response.body) {
            console.error('Response body is null, cannot stream');
            throw new Error('Response body is null');
          }
          
          // Process the SSE stream from the edge function
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let fullResponse = '';
          
          console.log('Starting to read stream');
          
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) {
                console.log('Stream complete');
                break;
              }
              
              // Decode the chunk
              const chunk = decoder.decode(value, { stream: true });
              console.log(`Received chunk (${chunk.length} bytes)`);
              
              // Process the SSE lines
              const lines = chunk.split('\n');
              for (const line of lines) {
                if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                  try {
                    const jsonStr = line.substring(6); // Remove 'data: ' prefix
                    if (jsonStr.trim()) {
                      const jsonData = JSON.parse(jsonStr);
                      const delta = jsonData.choices[0]?.delta?.content || '';
                      if (delta) {
                        fullResponse += delta;
                        onStream(delta);
                      }
                    }
                  } catch (e) {
                    console.error('Error parsing JSON from stream:', e);
                  }
                }
              }
            }
          } catch (readError) {
            console.error('Error reading stream:', readError);
            throw readError;
          }
          
          const endTime = Date.now();
          console.log(`Streaming response completed in ${endTime - startTime}ms`);
          
          // If this was the first successful message with notes or meta-summaries, mark context as sent
          if (!contextAlreadySent && (noteIds.length > 0 || metaSummaryIds.length > 0)) {
            sessionStorage.setItem(sessionKey, 'true');
            console.log(`Marked full context as sent for chat ${chatId}`);
          }
          
          return fullResponse;
        } catch (streamError) {
          console.error('Error with streaming chat completion:', streamError);
          toast({
            title: 'Error',
            description: 'Failed to stream AI response. Please try again.',
            variant: 'destructive',
          });
          return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
        }
      }
      
      // Non-streaming approach (fallback)
      console.log('Invoking chat-completion edge function with standard request');
      const startTime = Date.now();
      
      try {
        const { data, error } = await supabase.functions.invoke('chat-completion', {
          body: { 
            messages: contextMessages,
            chatId: chatId,
            noteIds: noteIds,
            metaSummaryIds: metaSummaryIds,
            isFirstMessage: isFirstMessage,
            contextAlreadySent: contextAlreadySent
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
  
  return { getAIResponse };
};
