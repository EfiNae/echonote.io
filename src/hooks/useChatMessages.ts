
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from "@/hooks/use-toast";
import { fetchChatMessages, createChatMessage, ChatMessage } from '@/services/chatMessageService';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const useChatMessages = (chatId?: string) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatKeyRef = useRef(Date.now().toString());
  const hasLoadedMessages = useRef(false);
  const previousChatIdRef = useRef<string | undefined>(chatId);
  
  // Fetch messages when chatId changes
  useEffect(() => {
    const loadMessages = async () => {
      if (!chatId) {
        setMessages([]);
        hasLoadedMessages.current = false;
        return;
      }
      
      // Don't refetch if we're already showing messages for this chat
      if (chatId === previousChatIdRef.current && hasLoadedMessages.current) {
        console.log(`Already showing messages for chat ID: ${chatId}, skipping fetch`);
        return;
      }
      
      try {
        setIsLoading(true);
        console.log(`Fetching messages for chat ID: ${chatId}`);
        const fetchedMessages = await fetchChatMessages(chatId);
        console.log(`Fetched ${fetchedMessages.length} messages for chat ID: ${chatId}`, fetchedMessages);
        
        setMessages(fetchedMessages.map(msg => ({ 
          role: msg.role, 
          content: msg.content 
        })));
        
        hasLoadedMessages.current = true;
        previousChatIdRef.current = chatId;
        
        // If no messages found, add a welcome message
        if (fetchedMessages.length === 0) {
          setMessages([{ 
            role: 'assistant', 
            content: "Hello! I'm your AI assistant. Let's brainstorm some ideas together. What topic would you like to explore today?" 
          }]);
        }
      } catch (error) {
        console.error('Error loading chat messages:', error);
        toast({
          title: "Error",
          description: "Failed to load chat messages.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadMessages();
  }, [chatId]);
  
  useEffect(() => {
    // Reset state if chat ID changes
    if (chatId && chatId !== previousChatIdRef.current) {
      previousChatIdRef.current = chatId;
      hasLoadedMessages.current = false;
      chatKeyRef.current = Date.now().toString();
    }
  }, [chatId]);
  
  const resetChat = useCallback(() => {
    console.log("Resetting chat messages");
    chatKeyRef.current = Date.now().toString();
    setMessages([]);
    hasLoadedMessages.current = false;
    previousChatIdRef.current = undefined;
  }, []);
  
  const addMessage = useCallback(async (message: string) => {
    // Don't add empty messages
    if (!message.trim() || !chatId) return Promise.resolve();
    
    console.log("Adding new message:", message);
    
    const userMessage = { role: 'user' as const, content: message };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    try {
      // Save the user message to the database
      await createChatMessage({
        chat_id: chatId,
        role: 'user',
        content: message
      });
      
      // Simulate AI response - this would be replaced with actual API call
      setTimeout(async () => {
        try {
          const aiResponse = { 
            role: 'assistant' as const, 
            content: `I've received your message about "${message}". What specific aspects would you like to explore further?` 
          };
          
          // Save the AI response to the database
          await createChatMessage({
            chat_id: chatId,
            role: 'assistant',
            content: aiResponse.content
          });
          
          setMessages(prev => [...prev, aiResponse]);
          setIsLoading(false);
        } catch (error) {
          console.error('Error generating response:', error);
          setIsLoading(false);
          toast({
            title: "Error",
            description: "Failed to generate AI response. Please try again.",
            variant: "destructive",
          });
        }
      }, 1000);
    } catch (error) {
      console.error('Error saving message:', error);
      setIsLoading(false);
      toast({
        title: "Error",
        description: "Failed to save your message. Please try again.",
        variant: "destructive",
      });
    }
  }, [chatId]);
  
  const addSystemMessage = useCallback(async (message: string) => {
    if (!chatId) return;
    
    console.log("Adding system message:", message);
    
    try {
      const systemMessage = { role: 'system' as const, content: message };
      
      // Save the system message to the database
      await createChatMessage({
        chat_id: chatId,
        role: 'system',
        content: message
      });
      
      setMessages(prev => [...prev, systemMessage]);
    } catch (error) {
      console.error('Error saving system message:', error);
    }
  }, [chatId]);
  
  const addAssistantMessage = useCallback(async (message: string) => {
    if (!chatId) return;
    
    console.log("Adding assistant message:", message);
    
    try {
      const assistantMessage = { role: 'assistant' as const, content: message };
      
      // Save the assistant message to the database
      await createChatMessage({
        chat_id: chatId,
        role: 'assistant',
        content: message
      });
      
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error saving assistant message:', error);
    }
  }, [chatId]);
  
  return {
    messages,
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    resetChat,
    chatKey: chatKeyRef.current,
    hasLoadedMessages: hasLoadedMessages.current
  };
};
