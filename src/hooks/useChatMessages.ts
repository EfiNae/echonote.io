
import { useState, useEffect } from 'react';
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
  const [initialMessageProcessed, setInitialMessageProcessed] = useState(false);

  // Process initial message if provided
  useEffect(() => {
    const processInitialMessage = async () => {
      if (initialMessage && !initialMessageProcessed) {
        console.log("Processing initial message in hook:", initialMessage);
        setInitialMessageProcessed(true);
        
        // Add user message
        const userMessage = { role: 'user' as const, content: initialMessage };
        setMessages(prev => [...prev, userMessage]);
        
        // Simulate AI response
        setIsLoading(true);
        setTimeout(() => {
          try {
            const aiResponse = {
              role: 'assistant' as const,
              content: `I've noted your thoughts on "${initialMessage}". Let's explore that further. What specific aspects would you like to develop?`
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
  }, [initialMessage, initialMessageProcessed]);

  const addMessage = (message: string) => {
    // Don't add empty messages
    if (!message.trim()) return;
    
    console.log("Adding new message:", message);
    
    const userMessage = { role: 'user' as const, content: message };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    // Simulate AI response - this would be replaced with actual API call
    setTimeout(() => {
      try {
        const aiResponse = { 
          role: 'assistant' as const, 
          content: `I've noted your thoughts on "${message}". Let's explore that further. What specific aspects would you like to develop?` 
        };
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
  };

  const addSystemMessage = (message: string) => {
    console.log("Adding system message:", message);
    const systemMessage = { role: 'system' as const, content: message };
    setMessages(prev => [...prev, systemMessage]);
  };

  const addAssistantMessage = (message: string) => {
    console.log("Adding assistant message:", message);
    const assistantMessage = { role: 'assistant' as const, content: message };
    setMessages(prev => [...prev, assistantMessage]);
  };

  return {
    messages,
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage
  };
};
