
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage, ChatMessagesOptions } from './types';
import { useChatStorage } from './useChatStorage';
import { useAIResponse } from './useAIResponse';

export { ChatMessage } from './types';

export const useChatMessages = (initialMessage?: string, chatId?: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  
  // Get database functions
  const { saveMessage, loadMessages } = useChatStorage(chatId);
  const { getAIResponse } = useAIResponse();

  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    const fetchMessages = async () => {
      try {
        setIsLoading(true);
        setIsError(false);

        // Load messages from the database
        const loadedMessages = await loadMessages();
        setMessages(loadedMessages);
      } catch (error) {
        console.error('Error fetching messages:', error);
        setIsError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMessages();

    // Set up realtime subscription
    const channel = supabase
      .channel(`brainstorming_chat_${chatId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'brainstorming_chat_messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const newMessage = payload.new as ChatMessage;
          setMessages((current) => [...current, newMessage]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, loadMessages]);

  // Add a message of any role (user, assistant, or system)
  const addMessage = async (content: string): Promise<ChatMessage | null> => {
    if (!chatId || !content.trim()) return null;

    try {
      // Save the user message to the database
      const message = await saveMessage({
        role: 'user',
        content: content.trim()
      });
      
      setIsLoading(true);
      
      // Get AI response
      const aiResponse = await getAIResponse(content, messages);
      
      // Save AI response to the database
      await saveMessage({
        role: 'assistant',
        content: aiResponse
      });
      
      setIsLoading(false);
      
      return message;
    } catch (error) {
      console.error('Error adding message:', error);
      setIsError(true);
      setIsLoading(false);
      return null;
    }
  };

  // Add a system message (context for AI, not shown to user)
  const addSystemMessage = async (content: string): Promise<ChatMessage | null> => {
    if (!chatId || !content.trim()) return null;
    
    try {
      // Save the system message to the database
      const message = await saveMessage({
        role: 'system',
        content: content.trim()
      });
      
      return message;
    } catch (error) {
      console.error('Error adding system message:', error);
      return null;
    }
  };

  // Add an assistant message directly without user input
  const addAssistantMessage = async (content: string): Promise<ChatMessage | null> => {
    if (!chatId || !content.trim()) return null;
    
    try {
      // Save the assistant message to the database
      const message = await saveMessage({
        role: 'assistant',
        content: content.trim()
      });
      
      return message;
    } catch (error) {
      console.error('Error adding assistant message:', error);
      return null;
    }
  };

  return {
    messages,
    isLoading,
    isError,
    addMessage,
    addSystemMessage,
    addAssistantMessage
  };
};
