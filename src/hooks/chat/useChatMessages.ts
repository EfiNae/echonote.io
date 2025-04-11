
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

  // Store the current active channel topic to prevent duplicate subscriptions
  const activeChannelTopicRef = useRef<string | null>(null);
  
  // Track if initial load has completed
  const initialLoadCompleted = useRef(false);
  
  // Create a ref to batch new messages and prevent UI flicker
  const messageQueueRef = useRef<ChatMessage[]>([]);
  const messageQueueTimerRef = useRef<number | null>(null);
  
  // Cleanup function to prevent memory leaks
  useEffect(() => {
    return () => {
      isMounted.current = false;
      
      // Clean up any active subscription when component unmounts
      if (subscriptionRef.current) {
        console.log('Component unmounting, cleaning up subscription');
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
        activeChannelTopicRef.current = null;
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

  // Load messages and set up realtime subscription
  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    const channelTopic = `brainstorming_chat_${chatId}`;
    
    // Skip if we already have an active subscription for this exact chat
    // Using our own topic tracking since RealtimeChannel doesn't expose .topic
    if (activeChannelTopicRef.current === channelTopic && subscriptionRef.current) {
      console.log(`Already subscribed to ${channelTopic}, skipping setup`);
      return;
    }

    console.log(`Setting up new subscription for ${channelTopic}, previous was: ${activeChannelTopicRef.current}`);

    // Set loading state for initial data fetch only
    if (!initialLoadCompleted.current) {
      setIsLoading(true);
    }

    // Fetch messages - this is independent of the subscription
    const fetchMessages = async () => {
      try {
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
    
    // Clean up previous subscription if it exists
    if (subscriptionRef.current) {
      console.log(`Cleaning up existing subscription before creating new one`);
      subscriptionRef.current.unsubscribe();
      subscriptionRef.current = null;
    }

    // Set up a new subscription with improved error handling
    try {
      console.log(`Creating new subscription for ${channelTopic}`);
      
      const channel = supabase
        .channel(channelTopic)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'brainstorming_chat_messages',
            filter: `chat_id=eq.${chatId}`,
          },
          (payload) => {
            console.log(`Received new message for chat ${chatId} at ${new Date().toISOString()}`);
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
              console.log('Duplicate message detected, ignoring');
            }
          }
        )
        .subscribe((status) => {
          console.log(`Subscription status for ${channelTopic}: ${status} at ${new Date().toISOString()}`);
        });

      // Store the subscription and channel topic in our refs
      subscriptionRef.current = channel;
      activeChannelTopicRef.current = channelTopic;
    } catch (error) {
      console.error(`Error setting up subscription for ${channelTopic}:`, error);
      // Reset refs on error to allow retry
      subscriptionRef.current = null;
      activeChannelTopicRef.current = null;
    }

    // Cleanup function
    return () => {
      console.log(`Cleanup function called for ${channelTopic}`);
      // Only clean up if this is still the active subscription
      if (subscriptionRef.current && activeChannelTopicRef.current === channelTopic) {
        console.log(`Cleaning up subscription for chat: ${channelTopic}`);
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
        activeChannelTopicRef.current = null;
      }
    };
  }, [chatId, loadMessages, processMessageQueue]); // Only dependencies that won't change often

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
