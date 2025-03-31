
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from "@/hooks/use-toast";

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const useChatMessages = (initialMessage?: string) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your AI assistant. Let's brainstorm some ideas together. What topic would you like to explore today?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const initialMessageProcessedRef = useRef(false);
  const chatKeyRef = useRef(Date.now().toString());

  // Reset messages and refs when chat key changes
  useEffect(() => {
    setMessages([
      { role: 'assistant', content: "Hello! I'm your AI assistant. Let's brainstorm some ideas together. What topic would you like to explore today?" }
    ]);
    initialMessageProcessedRef.current = false;
  }, [chatKeyRef.current]);

  // Process initial message if provided
  useEffect(() => {
    const processInitialMessage = async () => {
      if (initialMessage && !initialMessageProcessedRef.current) {
        console.log("Processing initial message in hook:", initialMessage);
        initialMessageProcessedRef.current = true;
        
        // Add user message
        const userMessage = { role: 'user' as const, content: initialMessage };
        setMessages(prev => [...prev, userMessage]);
        
        // Simulate AI response
        setIsLoading(true);
        setTimeout(() => {
          try {
            const aiResponse = {
              role: 'assistant' as const,
              content: `I've received your message about "${initialMessage}". What specific aspects would you like to explore further?`
            };
            setMessages(prev => [...prev, aiResponse]);
            setIsLoading(false);
          } catch (error) {
            console.error('Error generating response for initial message:', error);
            setIsLoading(false);
          }
        }, 1000);
      }
    };
    
    processInitialMessage();
  }, [initialMessage, chatKeyRef.current]);

  // Reset the processed flag when initial message changes
  useEffect(() => {
    if (initialMessage) {
      initialMessageProcessedRef.current = false;
      console.log("useChatMessages - Initial message updated, resetting processed flag:", initialMessage);
    }
  }, [initialMessage]);

  const resetChat = useCallback(() => {
    console.log("Resetting chat messages");
    chatKeyRef.current = Date.now().toString();
    setMessages([
      { role: 'assistant', content: "Hello! I'm your AI assistant. Let's brainstorm some ideas together. What topic would you like to explore today?" }
    ]);
    initialMessageProcessedRef.current = false;
  }, []);

  const addMessage = useCallback((message: string) => {
    // Don't add empty messages
    if (!message.trim()) return Promise.resolve();
    
    console.log("Adding new message:", message);
    
    const userMessage = { role: 'user' as const, content: message };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    return new Promise<void>((resolve) => {
      // Simulate AI response - this would be replaced with actual API call
      setTimeout(() => {
        try {
          const aiResponse = { 
            role: 'assistant' as const, 
            content: `I've received your message about "${message}". What specific aspects would you like to explore further?` 
          };
          setMessages(prev => [...prev, aiResponse]);
          setIsLoading(false);
          resolve();
        } catch (error) {
          console.error('Error generating response:', error);
          setIsLoading(false);
          toast({
            title: "Error",
            description: "Failed to generate AI response. Please try again.",
            variant: "destructive",
          });
          resolve();
        }
      }, 1000);
    });
  }, []);

  const addSystemMessage = useCallback((message: string) => {
    console.log("Adding system message:", message);
    const systemMessage = { role: 'system' as const, content: message };
    setMessages(prev => [...prev, systemMessage]);
  }, []);

  const addAssistantMessage = useCallback((message: string) => {
    console.log("Adding assistant message:", message);
    const assistantMessage = { role: 'assistant' as const, content: message };
    setMessages(prev => [...prev, assistantMessage]);
  }, []);

  return {
    messages,
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    resetChat,
    chatKey: chatKeyRef.current
  };
};
