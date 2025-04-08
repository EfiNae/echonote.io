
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
    
    // Placeholder for streaming response
    let streamingPlaceholder: ChatMessage | null = null;
    
    // Function to update the UI with streaming chunks
    const handlePartialResponse = (partialResponse: string) => {
      if (!streamingPlaceholder) {
        // Create a new placeholder message for streaming
        streamingPlaceholder = {
          role: 'assistant',
          content: partialResponse,
          timestamp: new Date().toISOString(),
        };
        
        // Add placeholder to UI
        setMessages(prev => [...prev, streamingPlaceholder!]);
      } else {
        // Update existing placeholder with new content
        setMessages(prev => 
          prev.map(msg => 
            msg === streamingPlaceholder 
              ? { ...msg, content: partialResponse }
              : msg
          )
        );
      }
    };
    
    try {
      // Use streaming response
      const fullResponse = await fetchAIResponse(
        userMessage, 
        messages, 
        isFirstMessage,
        handlePartialResponse
      );
      
      // If streaming was used, streamingPlaceholder contains our message
      if (streamingPlaceholder) {
        const finalMessage = {
          ...streamingPlaceholder,
          content: fullResponse, // Ensure we have the complete response
        };
        
        // Update UI with final message
        setMessages(prev => 
          prev.map(msg => 
            msg === streamingPlaceholder 
              ? finalMessage
              : msg
          )
        );
        
        // Save final message to database
        if (chatId) {
          await saveMessage(finalMessage);
        }
        
        return fullResponse;
      } else {
        // No streaming was used (fallback)
        const assistantMsg = {
          role: 'assistant' as const,
          content: fullResponse,
          timestamp: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, assistantMsg]);
        
        // Save to database if chatId is provided
        if (chatId) {
          await saveMessage(assistantMsg);
        }
        
        return fullResponse;
      }
    } finally {
      setIsLoading(false);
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
            
            // Note: We don't need to add the assistant message here as getAIResponse does that for us now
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
      
      // Generate AI response - this now handles adding the assistant message to the UI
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
