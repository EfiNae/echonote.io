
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
  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(null);
  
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
    
    // Create a placeholder message for streaming
    const placeholderMessage: ChatMessage = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };
    
    setStreamingMessage(placeholderMessage);
    
    try {
      // Create a streaming handler
      const handleStreamChunk = (chunk: string) => {
        setStreamingMessage(prev => {
          if (!prev) return null;
          return {
            ...prev,
            content: prev.content + chunk
          };
        });
      };
      
      // Get the response with streaming
      const response = await fetchAIResponse(userMessage, messages, isFirstMessage, handleStreamChunk);
      
      // Store the final message once streaming is complete
      if (streamingMessage) {
        const finalMessage: ChatMessage = {
          ...streamingMessage,
          content: response // Use the complete response
        };
        
        // Add the final message to the list
        setMessages(prev => [...prev, finalMessage]);
        
        // Save to database if chatId is provided
        if (chatId) {
          await saveMessage(finalMessage);
        }
      }
      
      return response;
    } finally {
      setIsLoading(false);
      setStreamingMessage(null);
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
      
      // Generate AI response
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
  
  // Get all messages including the currently streaming one if present
  const allMessages = streamingMessage 
    ? [...messages, streamingMessage]
    : messages;
  
  return {
    messages: allMessages.filter(msg => !msg.isHidden), // Filter out hidden messages for UI
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    getAIResponse
  };
};

// Re-export types for easier imports
export type { ChatMessage } from './types';
