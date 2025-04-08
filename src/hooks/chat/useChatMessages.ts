
import { useEffect, useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { ChatMessage, ChatMessagesOptions } from './types';
import { useChatStorage } from './useChatStorage';
import { useAIResponse } from './useAIResponse';

// Define the hook props
export interface UseChatMessagesReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  addMessage: (message: string) => Promise<void>;
  addSystemMessage: (message: string) => void;
  addAssistantMessage: (message: string) => void;
  getAIResponse: (userMessage: string) => Promise<string>;
}

export const useChatMessages = (
  initialMessage?: string,
  chatId?: string
): UseChatMessagesReturn => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [initialMessageProcessed, setInitialMessageProcessed] = useState<boolean>(false);
  const [hasFirstMessageBeenSent, setHasFirstMessageBeenSent] = useState<boolean>(false);
  const [streamingResponseId, setStreamingResponseId] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<boolean>(false);
  
  const { saveMessage, loadMessages } = useChatStorage(chatId);
  const { getAIResponse: fetchAIResponse } = useAIResponse(chatId);
  
  // On component mount, check if we've already marked this chat as having sent messages
  useEffect(() => {
    if (chatId) {
      const sessionKey = `chat-${chatId}-has-messages`;
      const hasMessages = sessionStorage.getItem(sessionKey) === 'true';
      
      if (hasMessages) {
        console.log(`Chat ${chatId} already has messages according to session storage`);
        setHasFirstMessageBeenSent(true);
      }
    }
  }, [chatId]);
  
  // Connection recovery mechanism
  useEffect(() => {
    if (connectionError) {
      const reconnectTimeout = setTimeout(() => {
        console.log('Attempting to recover from connection error...');
        setConnectionError(false);
      }, 5000); // Wait 5 seconds before allowing new requests
      
      return () => clearTimeout(reconnectTimeout);
    }
  }, [connectionError]);
  
  // Function to generate a unique message ID
  const generateMessageId = () => {
    return `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  };
  
  // Get AI response wrapper
  const getAIResponse = async (userMessage: string): Promise<string> => {
    setIsLoading(true);
    
    // Determine if this is the first message in the conversation
    const isFirstMessage = !hasFirstMessageBeenSent;
    if (!hasFirstMessageBeenSent) {
      setHasFirstMessageBeenSent(true);
      
      // Mark in session storage that this chat has messages
      if (chatId) {
        const sessionKey = `chat-${chatId}-has-messages`;
        sessionStorage.setItem(sessionKey, 'true');
        console.log(`Marked chat ${chatId} as having messages`);
      }
    }
    
    // Create a placeholder for the streaming response
    const streamingId = generateMessageId();
    setStreamingResponseId(streamingId);
    
    // Add an initial empty assistant message that will be updated during streaming
    const initialAssistantMsg: ChatMessage = {
      id: streamingId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      isStreaming: true
    };
    
    // Add the initial empty message
    setMessages(prev => [...prev, initialAssistantMsg]);
    
    try {
      // Start streaming the response, updating the message as chunks arrive
      const response = await fetchAIResponse(
        userMessage, 
        messages, 
        isFirstMessage,
        (chunk) => {
          // Update the streaming message with each new chunk
          setMessages(prev => {
            const updatedMessages = [...prev];
            const streamingMessageIndex = updatedMessages.findIndex(msg => msg.id === streamingId);
            
            if (streamingMessageIndex !== -1) {
              updatedMessages[streamingMessageIndex] = {
                ...updatedMessages[streamingMessageIndex],
                content: updatedMessages[streamingMessageIndex].content + chunk
              };
            }
            
            return updatedMessages;
          });
        }
      );
      
      // Stream is complete, mark the message as no longer streaming
      setMessages(prev => {
        const updatedMessages = [...prev];
        const streamingMessageIndex = updatedMessages.findIndex(msg => msg.id === streamingId);
        
        if (streamingMessageIndex !== -1) {
          updatedMessages[streamingMessageIndex] = {
            ...updatedMessages[streamingMessageIndex],
            isStreaming: false
          };
        }
        
        return updatedMessages;
      });
      
      // Save the complete message to the database
      if (chatId) {
        await saveMessage({
          role: 'assistant',
          content: response,
          timestamp: new Date().toISOString()
        });
      }
      
      return response;
    } catch (error) {
      console.error('Error getting AI response:', error);
      
      // Set connection error state to prevent rapid retries
      setConnectionError(true);
      
      // Update the streaming message to indicate error
      setMessages(prev => {
        const updatedMessages = [...prev];
        const streamingMessageIndex = updatedMessages.findIndex(msg => msg.id === streamingId);
        
        if (streamingMessageIndex !== -1) {
          updatedMessages[streamingMessageIndex] = {
            ...updatedMessages[streamingMessageIndex],
            content: updatedMessages[streamingMessageIndex].content + 
                    "\n\n[Error: Failed to complete the response. Please try again.]",
            isStreaming: false,
            isError: true
          };
        }
        
        return updatedMessages;
      });
      
      throw error;
    } finally {
      setIsLoading(false);
      setStreamingResponseId(null);
    }
  };
  
  // Load existing messages if chatId is provided
  useEffect(() => {
    if (chatId) {
      const fetchMessages = async () => {
        setIsLoading(true);
        try {
          const loadedMessages = await loadMessages();
          
          if (loadedMessages.length > 0) {
            console.log(`Loaded ${loadedMessages.length} messages from database for chat ${chatId}`);
            setMessages(loadedMessages);
            setInitialMessageProcessed(true);
            
            // Mark that this chat has messages
            setHasFirstMessageBeenSent(true);
            const sessionKey = `chat-${chatId}-has-messages`;
            sessionStorage.setItem(sessionKey, 'true');
            
          } else if (initialMessage && !initialMessageProcessed) {
            console.log("No messages in DB but initialMessage exists:", initialMessage);
            
            // Add the user message to local state
            const userMsg = { role: 'user' as const, content: initialMessage };
            setMessages([userMsg]);
            setInitialMessageProcessed(true);
            
            // Generate AI response immediately for the first message
            const aiResponse = await getAIResponse(initialMessage);
            
            // Add AI response to local state
            const assistantMsg = { 
              role: 'assistant' as const, 
              content: aiResponse, 
              timestamp: new Date().toISOString() 
            };
            setMessages(prev => [...prev, assistantMsg]);
            
            // Save both messages to database
            await saveMessage(userMsg);
            await saveMessage(assistantMsg);
          }
        } catch (error) {
          console.error('Error loading messages:', error);
          toast({
            title: 'Error',
            description: 'Failed to load chat messages. Please try again.',
            variant: 'destructive',
          });
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchMessages();
    } else if (initialMessage && !initialMessageProcessed) {
      // If no chatId but we have an initial message, just add it to the local state
      setMessages([{ role: 'user', content: initialMessage }]);
      
      // Add initial AI response
      setTimeout(() => {
        addAssistantMessage("Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?");
      }, 1000);
      
      setInitialMessageProcessed(true);
    }
  }, [chatId, initialMessage, initialMessageProcessed]);

  const addMessage = async (content: string): Promise<void> => {
    if (!content.trim()) return;
    
    // Check if we're currently in error recovery mode
    if (connectionError) {
      toast({
        title: 'Wait a moment',
        description: 'Please wait a few seconds before trying again.',
        variant: 'default',
      });
      return;
    }
    
    const userMessage: ChatMessage = {
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };
    
    // Add the user message to the UI immediately
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    try {
      // Save message to database if chatId is provided
      if (chatId) {
        await saveMessage(userMessage);
      }
      
      // Generate AI response with streaming
      await getAIResponse(content);
    } catch (error) {
      console.error('Error adding message:', error);
      toast({
        title: 'Error',
        description: 'Failed to process your message. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const addSystemMessage = (content: string): void => {
    const systemMessage: ChatMessage = {
      role: 'system',
      content,
      timestamp: new Date().toISOString(),
      isHidden: true, // Hide system messages from UI
    };
    
    setMessages(prev => [...prev, systemMessage]);
    
    // Save to database if chatId is provided
    if (chatId) {
      saveMessage(systemMessage);
    }
  };
  
  const addAssistantMessage = (content: string): void => {
    const assistantMessage: ChatMessage = {
      role: 'assistant',
      content,
      timestamp: new Date().toISOString(),
    };
    
    setMessages(prev => [...prev, assistantMessage]);
    
    // Save to database if chatId is provided
    if (chatId) {
      saveMessage(assistantMessage);
    }
  };
  
  return {
    messages: messages.filter(msg => !msg.isHidden), // Filter out hidden messages for UI
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    getAIResponse
  };
};

// Re-export types for easier imports
export type { ChatMessage } from './types';
