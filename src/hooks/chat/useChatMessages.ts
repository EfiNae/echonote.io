
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export const useChatMessages = (chatId: string | undefined) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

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

        const { data, error } = await supabase
          .from('brainstorming_chat_messages')
          .select('*')
          .eq('chat_id', chatId)
          .order('created_at', { ascending: true });

        if (error) {
          throw error;
        }

        setMessages(data as ChatMessage[]);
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
  }, [chatId]);

  const addMessage = async (role: 'user' | 'assistant', content: string) => {
    if (!chatId) return null;

    try {
      const { data, error } = await supabase
        .from('brainstorming_chat_messages')
        .insert({
          chat_id: chatId,
          role,
          content,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data as ChatMessage;
    } catch (error) {
      console.error('Error adding message:', error);
      return null;
    }
  };

  return {
    messages,
    isLoading,
    isError,
    addMessage,
  };
};
