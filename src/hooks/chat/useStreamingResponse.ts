
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export const useStreamingResponse = (chatId?: string) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamedText, setCurrentStreamedText] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);

  // Function to abort ongoing streaming
  const abortStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      abortStreaming();
    };
  }, []);

  // Function to get streaming AI response
  const getStreamingResponse = async (
    userMessage: string,
    messages: Array<{ role: string; content: string; isHidden?: boolean }>,
    isFirstMessage: boolean
  ): Promise<string> => {
    setIsStreaming(true);
    setCurrentStreamedText('');
    
    // Create a new abort controller for this request
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    
    try {
      console.log(`Getting streaming response for chat ${chatId || 'none'}`);
      
      // Collect all previous messages to provide context (excluding system messages)
      const contextMessages = messages
        .filter(msg => !msg.isHidden)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));
      
      // Add the new user message
      contextMessages.push({ role: 'user', content: userMessage });
      
      // Get note IDs for this chat if we have a chatId
      let noteIds: string[] = [];
      let metaSummaryIds: string[] = [];
      
      if (chatId) {
        // Note: This part would be the same logic as in useAIResponse
        // for fetching notes and meta-summaries
      }
      
      // Check if this chat has already received the full context
      const sessionKey = `chat-${chatId}-context-sent`;
      let contextAlreadySent = sessionStorage.getItem(sessionKey) === 'true';
      
      // Prepare parameters for the streaming request
      const params = {
        messages: contextMessages,
        chatId: chatId,
        noteIds: noteIds,
        metaSummaryIds: metaSummaryIds,
        isFirstMessage: isFirstMessage,
        contextAlreadySent: contextAlreadySent,
        stream: true // Request streaming response
      };
      
      // Initiate the streaming request
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: params
        // Remove the signal option as it's not supported in FunctionInvokeOptions
      });
      
      if (error) {
        console.error('Error calling streaming chat-completion:', error);
        throw error;
      }
      
      // Extract the ReadableStream from the response
      const stream = data.stream;
      if (!stream) {
        throw new Error('No stream in response');
      }
      
      // Process the stream
      let fullText = '';
      const reader = stream.getReader();
      
      try {
        while (true) {
          // Use AbortController signal to check if aborted
          if (abortControllerRef.current === null) {
            console.log('Streaming aborted');
            break;
          }
          
          const { done, value } = await reader.read();
          if (done) break;
          
          // Convert the chunk to text
          const chunkText = new TextDecoder().decode(value);
          
          // Parse the SSE format (each chunk starts with 'data: ')
          const chunks = chunkText.split('\n\n')
            .filter(chunk => chunk.trim() !== '')
            .map(chunk => {
              const data = chunk.replace(/^data: /, '').trim();
              return data === '[DONE]' ? null : JSON.parse(data);
            })
            .filter(Boolean);
          
          // Extract delta content from each chunk
          for (const chunk of chunks) {
            if (chunk && chunk.choices && chunk.choices[0]?.delta?.content) {
              const content = chunk.choices[0].delta.content;
              fullText += content;
              setCurrentStreamedText(fullText);
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
      
      // Mark that full context has been sent if this was successful
      if (!contextAlreadySent && chatId) {
        sessionStorage.setItem(sessionKey, 'true');
      }
      
      return fullText;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Streaming was aborted');
        return currentStreamedText || 'Message generation was cancelled.';
      }
      
      console.error('Error in streaming response:', error);
      toast({
        title: 'Error',
        description: 'Failed to get AI response. Please try again.',
        variant: 'destructive',
      });
      
      return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };
  
  return {
    getStreamingResponse,
    isStreaming,
    currentStreamedText,
    abortStreaming
  };
};
