
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from './types';
import { useChatStorage } from './useChatStorage';
import { useAIResponse } from './useAIResponse';

export { type ChatMessage } from './types';

export const useChatMessages = (initialMessage?: string, chatId?: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  
  // Use ref to track subscription to prevent multiple subscriptions
  const subscriptionRef = useRef<{ channel: any; unsubscribed: boolean }>({
    channel: null,
    unsubscribed: false
  });
  
  // Track if the component is mounted to prevent state updates after unmounting
  const isMountedRef = useRef(true);
  
  // Get database functions
  const { saveMessage, loadMessages } = useChatStorage(chatId);
  const { getAIResponse } = useAIResponse();

  // Clear subscription on unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      
      // Make sure we clean up the subscription
      if (subscriptionRef.current.channel && !subscriptionRef.current.unsubscribed) {
        try {
          supabase.removeChannel(subscriptionRef.current.channel);
          subscriptionRef.current.unsubscribed = true;
          subscriptionRef.current.channel = null;
        } catch (err) {
          console.error('Error removing channel:', err);
        }
      }
    };
  }, []);

  // Load messages when chatId changes
  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    
    const fetchMessages = async () => {
      try {
        setIsLoading(true);
        setIsError(false);

        // Load messages from the database
        const loadedMessages = await loadMessages();
        
        if (isMountedRef.current && !isCancelled) {
          setMessages(loadedMessages);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error fetching messages:', error);
        if (isMountedRef.current && !isCancelled) {
          setIsError(true);
          setIsLoading(false);
        }
      }
    };

    fetchMessages();
    
    // Clean up previous subscription if it exists
    if (subscriptionRef.current.channel && !subscriptionRef.current.unsubscribed) {
      try {
        supabase.removeChannel(subscriptionRef.current.channel);
        subscriptionRef.current.unsubscribed = true;
        subscriptionRef.current.channel = null;
      } catch (err) {
        console.error('Error removing channel:', err);
      }
    }
    
    // Set up realtime subscription if chatId exists
    if (chatId && isMountedRef.current) {
      const channelName = `brainstorming_chat_${chatId}`;
      
      try {
        const channel = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'brainstorming_chat_messages',
              filter: `chat_id=eq.${chatId}`,
            },
            (payload) => {
              const newMessage = payload.new as any;
              
              if (isMountedRef.current && !isCancelled) {
                setMessages((current) => {
                  // Avoid duplicates by checking if the message already exists
                  if (current.some(msg => msg.id === newMessage.id)) {
                    return current;
                  }
                  
                  // Add the new message
                  return [...current, {
                    id: newMessage.id,
                    role: newMessage.role,
                    content: newMessage.content,
                    timestamp: newMessage.created_at,
                    isHidden: newMessage.is_hidden
                  }];
                });
              }
            }
          )
          .subscribe((status) => {
            console.log(`Subscription status for ${channelName}:`, status);
          });
        
        subscriptionRef.current = {
          channel,
          unsubscribed: false
        };
      } catch (err) {
        console.error('Error setting up channel:', err);
      }
    }

    return () => {
      isCancelled = true;
      
      // Only clean up if we're switching chats
      if (subscriptionRef.current.channel && !subscriptionRef.current.unsubscribed) {
        try {
          supabase.removeChannel(subscriptionRef.current.channel);
          subscriptionRef.current.unsubscribed = true;
          subscriptionRef.current.channel = null;
        } catch (err) {
          console.error('Error removing channel:', err);
        }
      }
    };
  }, [chatId, loadMessages]);

  // Add a message of any role (user, assistant, or system)
  const addMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    if (!chatId || !content.trim()) {
      return Promise.reject("Cannot add message: no chat ID or empty content");
    }

    try {
      // Create the user message with a stable ID
      const userMessageData: ChatMessage = {
        role: 'user',
        content: content.trim(),
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      };
      
      // Save to database
      await saveMessage(userMessageData);
      
      setIsLoading(true);
      
      // Get AI response
      const aiResponse = await getAIResponse(content, messages);
      
      if (!isMountedRef.current) return userMessageData;
      
      // Create and save the AI response with a stable ID
      const assistantMessageData: ChatMessage = {
        role: 'assistant',
        content: aiResponse,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      };
      
      await saveMessage(assistantMessageData);
      
      if (isMountedRef.current) {
        setIsLoading(false);
      }
      
      return userMessageData;
    } catch (error) {
      console.error('Error adding message:', error);
      if (isMountedRef.current) {
        setIsError(true);
        setIsLoading(false);
      }
      throw error;
    }
  }, [chatId, getAIResponse, messages, saveMessage]);

  // Add a system message (context for AI, not shown to user)
  const addSystemMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    if (!chatId || !content.trim()) {
      return Promise.reject("Cannot add system message: no chat ID or empty content");
    }
    
    try {
      // Create the system message with a stable ID
      const systemMessageData: ChatMessage = {
        role: 'system',
        content: content.trim(),
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        isHidden: true
      };
      
      // Save to database
      await saveMessage(systemMessageData);
      
      return systemMessageData;
    } catch (error) {
      console.error('Error adding system message:', error);
      throw error;
    }
  }, [chatId, saveMessage]);

  // Add an assistant message directly without user input
  const addAssistantMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    if (!chatId || !content.trim()) {
      return Promise.reject("Cannot add assistant message: no chat ID or empty content");
    }
    
    try {
      // Create the assistant message with a stable ID
      const assistantMessageData: ChatMessage = {
        role: 'assistant',
        content: content.trim(),
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      };
      
      // Save to database
      await saveMessage(assistantMessageData);
      
      return assistantMessageData;
    } catch (error) {
      console.error('Error adding assistant message:', error);
      throw error;
    }
  }, [chatId, saveMessage]);

  return {
    messages,
    isLoading,
    isError,
    addMessage,
    addSystemMessage,
    addAssistantMessage
  };
};
