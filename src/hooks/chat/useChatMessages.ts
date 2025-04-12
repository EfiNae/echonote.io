
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from './types';
import { useChatStorage } from './useChatStorage';
import { useAIResponse } from './useAIResponse';
import { RealtimeChannel } from '@supabase/supabase-js';

export { type ChatMessage } from './types';

export const useChatMessages = (initialMessage?: string, chatId?: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  
  // Get database functions
  const { saveMessage, loadMessages } = useChatStorage(chatId);
  const { getAIResponse } = useAIResponse();
  
  // Use a ref to track active subscription channel
  const subscriptionRef = useRef<RealtimeChannel | null>(null);
  
  // Track if component is mounted
  const isMounted = useRef(true);

  // Track if initial load has completed
  const initialLoadCompleted = useRef(false);
  
  // Create a ref to track the current chatId to detect changes
  const currentChatIdRef = useRef<string | undefined>(chatId);
  
  // Create a ref to batch new messages and prevent UI flicker
  const messageQueueRef = useRef<ChatMessage[]>([]);
  const messageQueueTimerRef = useRef<number | null>(null);
  
  // Cleanup function to prevent memory leaks
  useEffect(() => {
    return () => {
      console.log('[useChatMessages] Component unmounting, cleaning up');
      isMounted.current = false;
      
      // Clean up any active subscription when component unmounts
      if (subscriptionRef.current) {
        console.log('[useChatMessages] Cleaning up subscription on unmount');
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      
      // Clear any pending timers
      if (messageQueueTimerRef.current) {
        clearTimeout(messageQueueTimerRef.current);
        messageQueueTimerRef.current = null;
      }
    };
  }, []);

  // Function to process the message queue and update state
  const processMessageQueue = useCallback(() => {
    if (messageQueueRef.current.length > 0 && isMounted.current) {
      setMessages(current => {
        // Filter out duplicates when merging queued messages with current messages
        const allMessages = [...current];
        
        messageQueueRef.current.forEach(newMsg => {
          // Only add if not a duplicate
          if (!allMessages.some(msg => msg.id === newMsg.id)) {
            allMessages.push(newMsg);
          }
        });
        
        // Clear the queue
        messageQueueRef.current = [];
        
        // Sort by timestamp to ensure proper order
        return allMessages.sort((a, b) => {
          return new Date(a.timestamp || '').getTime() - new Date(b.timestamp || '').getTime();
        });
      });
    }
    
    messageQueueTimerRef.current = null;
  }, []);

  // Set up function to create and manage subscription - separate from the effect
  const setupSubscription = useCallback((id: string) => {
    // If we already have a subscription for this chat ID, don't create another one
    if (subscriptionRef.current) {
      console.log(`[useChatMessages] Already have an active subscription for chat ID, skipping setup`);
      return;
    }
    
    console.log(`[useChatMessages] Setting up subscription for chat ${id}`);
    const channelName = `brainstorming_chat_${id}`;
    
    try {
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'brainstorming_chat_messages',
            filter: `chat_id=eq.${id}`,
          },
          (payload) => {
            const newMessage = payload.new as any;
            
            // Add to the message queue instead of directly updating state
            const isDuplicate = messageQueueRef.current.some(msg => msg.id === newMessage.id) || 
                              messages.some(msg => msg.id === newMessage.id);
                              
            if (!isDuplicate) {
              messageQueueRef.current.push({
                id: newMessage.id,
                role: newMessage.role,
                content: newMessage.content,
                timestamp: newMessage.created_at,
                isHidden: newMessage.is_hidden
              } as ChatMessage);
              
              // Schedule a state update if not already scheduled
              if (!messageQueueTimerRef.current && isMounted.current) {
                messageQueueTimerRef.current = window.setTimeout(processMessageQueue, 100);
              }
            } else {
              console.log('[useChatMessages] Duplicate message detected, ignoring');
            }
          }
        )
        .subscribe();

      // Store the subscription in our ref
      subscriptionRef.current = channel;
      console.log(`[useChatMessages] Successfully set up subscription for ${channelName}`);
    } catch (error) {
      console.error(`[useChatMessages] Error setting up subscription:`, error);
      // Reset ref on error to allow retry
      subscriptionRef.current = null;
    }
  }, [messages, processMessageQueue]);

  // Load messages and set up realtime subscription - with fixed subscription handling
  useEffect(() => {
    // Skip if no chatId
    if (!chatId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    // Check if this is a new chat ID
    const isNewChat = chatId !== currentChatIdRef.current;
    
    // Log diagnostic info
    console.log(`[useChatMessages] useEffect for chatId: ${chatId}, current: ${currentChatIdRef.current}, isNewChat: ${isNewChat}, initialLoadCompleted: ${initialLoadCompleted.current}`);
    
    // Update current chat ID reference
    currentChatIdRef.current = chatId;
    
    // If chat ID changed, clean up previous subscription
    if (isNewChat && subscriptionRef.current) {
      console.log(`[useChatMessages] Chat ID changed, cleaning up previous subscription`);
      subscriptionRef.current.unsubscribe();
      subscriptionRef.current = null;
      initialLoadCompleted.current = false;
    }

    // Set loading state for initial data fetch only
    if (!initialLoadCompleted.current) {
      console.log(`[useChatMessages] Initial load not completed, setting loading state`);
      setIsLoading(true);
    }

    // Fetch messages independent of subscription
    const fetchMessages = async () => {
      try {
        console.log(`[useChatMessages] Loading messages for chatId: ${chatId}`);
        // Load messages from the database
        const loadedMessages = await loadMessages();
        
        if (isMounted.current) {
          console.log(`[useChatMessages] Loaded ${loadedMessages.length} messages from database for chat ${chatId}`);
          setMessages(loadedMessages);
          setIsLoading(false);
          initialLoadCompleted.current = true;
        }
      } catch (error) {
        console.error('[useChatMessages] Error fetching messages:', error);
        if (isMounted.current) {
          setIsError(true);
          setIsLoading(false);
        }
      }
    };

    // Only fetch messages if this is a new chat or initial load hasn't completed
    if (isNewChat || !initialLoadCompleted.current) {
      fetchMessages();
    }
    
    // Set up subscription if needed
    if (!subscriptionRef.current) {
      setupSubscription(chatId);
    }

    // Cleanup function - only runs when chatId changes or component unmounts
    return () => {
      if (isNewChat && subscriptionRef.current) {
        console.log(`[useChatMessages] Cleaning up subscription on chat change from ${currentChatIdRef.current} to ${chatId}`);
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
    };
  }, [chatId, loadMessages, setupSubscription]);

  // Optimize the addMessage function to reduce delay in first response
  const addMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    if (!chatId || !content.trim()) {
      return Promise.reject("Cannot add message: no chat ID or empty content");
    }

    try {
      setIsLoading(true);
      
      // Create the user message
      const userMessageData: ChatMessage = {
        role: 'user',
        content: content.trim(),
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      };
      
      // Optimistically add user message to local state to show immediately
      setMessages(prev => [...prev, userMessageData]);
      
      // Start AI response generation and saving in parallel
      const saveUserPromise = saveMessage(userMessageData);
      
      // Get AI response and save the message simultaneously
      const [aiResponse] = await Promise.all([
        getAIResponse(content, messages),
        saveUserPromise
      ]);
      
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
