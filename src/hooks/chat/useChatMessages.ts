
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from './types';
import { useChatStorage } from './useChatStorage';
import { useAIResponse } from './useAIResponse';
import { RealtimeChannel } from '@supabase/supabase-js';

export { type ChatMessage } from './types';

export const useChatMessages = (initialMessage?: string, chatId?: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  
  // Get database functions
  const { saveMessage, loadMessages } = useChatStorage(chatId);
  const { getAIResponse } = useAIResponse();
  
  // Use a ref to track active subscription channel
  const subscriptionRef = useRef<RealtimeChannel | null>(null);
  
  // Track if component is mounted
  const isMounted = useRef(true);

  // Track active subscriptions by chat ID to avoid duplicates
  const activeSubscriptionId = useRef<string | null>(null);
  
  // Track if initial load has completed
  const initialLoadCompleted = useRef(false);
  
  // Cleanup function to prevent memory leaks
  useEffect(() => {
    return () => {
      isMounted.current = false;
      
      // Clean up any active subscription when component unmounts
      if (subscriptionRef.current) {
        console.log('Component unmounting, cleaning up subscription');
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
        activeSubscriptionId.current = null;
      }
    };
  }, []);

  // Load messages and set up realtime subscription
  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    // Create a unique subscription identifier
    const subscriptionId = `brainstorming_chat_${chatId}`;
    
    // Only setup new subscription if this chat ID is different from the current one
    if (activeSubscriptionId.current === subscriptionId && subscriptionRef.current) {
      console.log(`Subscription for ${subscriptionId} already exists, skipping setup`);
      return;
    }

    // Clean up previous subscription if it exists
    if (subscriptionRef.current) {
      console.log(`Cleaning up previous subscription for chat`);
      subscriptionRef.current.unsubscribe();
      subscriptionRef.current = null;
      activeSubscriptionId.current = null;
      initialLoadCompleted.current = false;
    }

    const fetchMessages = async () => {
      try {
        setIsLoading(true);
        setIsError(false);

        // Load messages from the database
        const loadedMessages = await loadMessages();
        
        if (isMounted.current) {
          setMessages(loadedMessages);
          setIsLoading(false);
          initialLoadCompleted.current = true;
        }
      } catch (error) {
        console.error('Error fetching messages:', error);
        if (isMounted.current) {
          setIsError(true);
          setIsLoading(false);
        }
      }
    };

    fetchMessages();

    // Don't set up a new subscription if one already exists
    if (subscriptionRef.current || activeSubscriptionId.current === subscriptionId) {
      return;
    }
    
    // Set up realtime subscription with proper cleanup
    console.log(`Setting up subscription for chat: ${subscriptionId}`);
    
    const channel = supabase
      .channel(subscriptionId)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'brainstorming_chat_messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          console.log(`Received new message for chat ${chatId}`);
          const newMessage = payload.new as any;
          
          // Check for duplicate messages (prevent doubles)
          setMessages((current) => {
            const isDuplicate = current.some(msg => msg.id === newMessage.id);
            if (isDuplicate) {
              console.log('Duplicate message detected, ignoring');
              return current;
            }
            return [...current, {
              id: newMessage.id,
              role: newMessage.role,
              content: newMessage.content,
              timestamp: newMessage.created_at,
              isHidden: newMessage.is_hidden
            } as ChatMessage];
          });
        }
      )
      .subscribe((status) => {
        console.log(`Subscription status for ${subscriptionId}: ${status}`);
      });

    // Store the subscription in the ref for cleanup
    subscriptionRef.current = channel;
    activeSubscriptionId.current = subscriptionId;

    // Clean up subscription when component unmounts or chatId changes
    return () => {
      console.log(`Cleanup function called for ${subscriptionId}`);
      if (subscriptionRef.current && activeSubscriptionId.current === subscriptionId) {
        console.log(`Cleaning up subscription for chat: ${subscriptionId}`);
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
        activeSubscriptionId.current = null;
      }
    };
  }, [chatId, loadMessages]);

  // Add a message of any role (user, assistant, or system)
  const addMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    if (!chatId || !content.trim()) {
      return Promise.reject("Cannot add message: no chat ID or empty content");
    }

    try {
      // Create the user message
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
      
      // Create and save the AI response
      const assistantMessageData: ChatMessage = {
        role: 'assistant',
        content: aiResponse,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      };
      
      await saveMessage(assistantMessageData);
      
      if (isMounted.current) {
        setIsLoading(false);
      }
      
      return userMessageData;
    } catch (error) {
      console.error('Error adding message:', error);
      if (isMounted.current) {
        setIsError(true);
        setIsLoading(false);
      }
      throw error;
    }
  }, [chatId, messages, saveMessage, getAIResponse]);

  // Add a system message (context for AI, not shown to user)
  const addSystemMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    if (!chatId || !content.trim()) {
      return Promise.reject("Cannot add system message: no chat ID or empty content");
    }
    
    try {
      // Create the system message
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
      // Create the assistant message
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
