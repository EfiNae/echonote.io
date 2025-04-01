
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Define the structure of a chat message
interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}

// Define the hook props
interface UseChatMessagesProps {
  (initialMessage?: string, chatId?: string): {
    messages: ChatMessage[];
    isLoading: boolean;
    addMessage: (message: string) => Promise<void>;
    addSystemMessage: (message: string) => void;
    addAssistantMessage: (message: string) => void;
  };
}

export const useChatMessages: UseChatMessagesProps = (initialMessage, chatId) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [initialMessageProcessed, setInitialMessageProcessed] = useState<boolean>(false);
  
  // Load existing messages if chatId is provided
  useEffect(() => {
    if (chatId) {
      const loadMessages = async () => {
        setIsLoading(true);
        try {
          const { data, error } = await supabase
            .from('brainstorming_chat_messages')
            .select('*')
            .eq('chat_id', chatId)
            .order('created_at', { ascending: true });
            
          if (error) {
            throw error;
          }
          
          if (data && data.length > 0) {
            setMessages(data.map(msg => ({
              id: msg.id,
              // Ensure role is cast to one of the valid types
              role: msg.role as 'user' | 'assistant' | 'system',
              content: msg.content,
              timestamp: msg.created_at
            })));
            setInitialMessageProcessed(true);
          } else if (initialMessage && !initialMessageProcessed) {
            // If we have an initial message but no messages in the database,
            // add it as the first user message and respond with an assistant message
            const userMsg = { role: 'user' as const, content: initialMessage };
            setMessages([userMsg]);
            
            // Save the initial message to the database
            await supabase
              .from('brainstorming_chat_messages')
              .insert({
                chat_id: chatId,
                role: 'user',
                content: initialMessage
              });
              
            // Add initial AI response
            setTimeout(() => {
              addAssistantMessage("Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?");
            }, 1000);
            
            setInitialMessageProcessed(true);
          }
        } catch (error) {
          console.error('Error loading messages:', error);
        } finally {
          setIsLoading(false);
        }
      };
      
      loadMessages();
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
        await supabase
          .from('brainstorming_chat_messages')
          .insert({
            chat_id: chatId,
            role: 'user',
            content
          });
      }
      
      // Simulate AI response for now
      setTimeout(() => {
        addAssistantMessage(`Thanks for sharing. I'm thinking about your message: "${content}". What specific aspects would you like to explore?`);
        setIsLoading(false);
      }, 1500);
    } catch (error) {
      console.error('Error adding message:', error);
      setIsLoading(false);
    }
  };
  
  const addSystemMessage = (content: string): void => {
    const systemMessage: ChatMessage = {
      role: 'system',
      content,
      timestamp: new Date().toISOString(),
    };
    
    setMessages(prev => [...prev, systemMessage]);
    
    // Save to database if chatId is provided
    if (chatId) {
      // Use immediately invoked async function for proper error handling
      (async () => {
        try {
          await supabase
            .from('brainstorming_chat_messages')
            .insert({
              chat_id: chatId,
              role: 'system',
              content
            });
        } catch (error) {
          console.error('Error adding system message:', error);
        }
      })();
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
      // Use immediately invoked async function for proper error handling
      (async () => {
        try {
          await supabase
            .from('brainstorming_chat_messages')
            .insert({
              chat_id: chatId,
              role: 'assistant',
              content
            });
        } catch (error) {
          console.error('Error adding assistant message:', error);
        }
      })();
    }
  };
  
  return {
    messages,
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
  };
};
