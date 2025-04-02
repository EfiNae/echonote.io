
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { fetchChatNotes } from '@/services/brainstormingService';

// Define the structure of a chat message
export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
  isHidden?: boolean;
}

// Define the hook props
interface UseChatMessagesProps {
  (initialMessage?: string, chatId?: string): {
    messages: ChatMessage[];
    isLoading: boolean;
    addMessage: (message: string) => Promise<void>;
    addSystemMessage: (message: string) => void;
    addAssistantMessage: (message: string) => void;
    getAIResponse: (userMessage: string) => Promise<string>;
  };
}

export const useChatMessages: UseChatMessagesProps = (initialMessage, chatId) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [initialMessageProcessed, setInitialMessageProcessed] = useState<boolean>(false);
  const [hasFirstMessageBeenSent, setHasFirstMessageBeenSent] = useState<boolean>(false);
  
  // Get AI response from our edge function
  const getAIResponse = async (userMessage: string): Promise<string> => {
    try {
      setIsLoading(true);
      
      // Collect all previous messages to provide context (excluding hidden system messages)
      const contextMessages = messages
        .filter(msg => !msg.isHidden)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));
      
      // Add the new user message
      contextMessages.push({ role: 'user', content: userMessage });
      
      console.log("Calling AI with context messages count:", contextMessages.length);
      
      // Determine if this is the first message in the conversation
      // This will be true if there are no messages yet, or if only the initial system messages exist
      const isFirstMessage = !hasFirstMessageBeenSent;
      if (!hasFirstMessageBeenSent) {
        setHasFirstMessageBeenSent(true);
      }
      
      // Get note IDs for the current chat if we have a chatId
      let noteIds: string[] = [];
      if (chatId) {
        try {
          const notes = await fetchChatNotes(chatId);
          noteIds = notes.map(note => note.id);
          console.log(`Found ${noteIds.length} attached notes for chat ${chatId}`);
        } catch (error) {
          console.error('Error fetching notes for chat:', error);
        }
      }
      
      // Call our edge function with chatId and noteIds
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { 
          messages: contextMessages,
          chatId: chatId,
          noteIds: noteIds,
          isFirstMessage: isFirstMessage // Tell the edge function if this is the first message
        }
      });
      
      if (error) {
        console.error('Error calling AI assistant:', error);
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
      
      return data.response;
    } catch (error) {
      console.error('Error getting AI response:', error);
      toast({
        title: 'Error',
        description: 'Failed to get AI response. Please try again.',
        variant: 'destructive',
      });
      return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
    } finally {
      setIsLoading(false);
    }
  };
  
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
            // Only show non-system messages to the user
            setMessages(data.map(msg => ({
              id: msg.id,
              role: msg.role as 'user' | 'assistant' | 'system',
              content: msg.content,
              timestamp: msg.created_at,
              isHidden: msg.role === 'system' // Hide system messages from UI
            })));
            setInitialMessageProcessed(true);
            
            // If we loaded existing messages, they've already been through the "first message" phase
            setHasFirstMessageBeenSent(true);
          } else if (initialMessage && !initialMessageProcessed) {
            console.log("No messages in DB but initialMessage exists:", initialMessage);
            
            // Add the user message to local state
            const userMsg = { role: 'user' as const, content: initialMessage };
            setMessages([userMsg]);
            setInitialMessageProcessed(true);
            
            // Generate AI response immediately for the first message
            const aiResponse = await getAIResponse(initialMessage);
            
            // Add AI response to local state
            const assistantMsg = { role: 'assistant' as const, content: aiResponse, timestamp: new Date().toISOString() };
            setMessages(prev => [...prev, assistantMsg]);
            
            try {
              // Save both messages to database
              await supabase
                .from('brainstorming_chat_messages')
                .insert([
                  {
                    chat_id: chatId,
                    role: 'user',
                    content: initialMessage
                  },
                  {
                    chat_id: chatId,
                    role: 'assistant',
                    content: aiResponse
                  }
                ]);
            } catch (error) {
              console.error('Error saving messages to database:', error);
            }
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
        try {
          await supabase
            .from('brainstorming_chat_messages')
            .insert({
              chat_id: chatId,
              role: 'user',
              content
            });
        } catch (error) {
          console.error('Error saving user message to database:', error);
          // Continue anyway to get AI response
        }
      }
      
      // Generate AI response
      const aiResponse = await getAIResponse(content);
      
      // Add AI response
      addAssistantMessage(aiResponse);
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
    messages: messages.filter(msg => !msg.isHidden), // Filter out hidden messages for UI
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    getAIResponse
  };
};
