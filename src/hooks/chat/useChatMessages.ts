
import { useEffect, useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { ChatMessage, ChatMessagesOptions } from './types';
import { useChatStorage } from './useChatStorage';
import { useAIResponse } from './useAIResponse';

// Define the hook props
export interface UseChatMessagesReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  isStreaming: boolean;
  streamedResponse: string;
  addMessage: (message: string) => Promise<void>;
  addSystemMessage: (message: string) => void;
  addAssistantMessage: (message: string) => void;
  getAIResponse: (userMessage: string) => Promise<string>;
  cancelStreaming: () => void;
  suggestedActions: string[];
}

export const useChatMessages = (
  initialMessage?: string,
  chatId?: string
): UseChatMessagesReturn => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [initialMessageProcessed, setInitialMessageProcessed] = useState<boolean>(false);
  const [hasFirstMessageBeenSent, setHasFirstMessageBeenSent] = useState<boolean>(false);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);
  
  const { saveMessage, loadMessages } = useChatStorage(chatId);
  const { 
    getAIResponse: fetchAIResponse, 
    isStreaming, 
    currentStreamedText,
    abortStreaming 
  } = useAIResponse(chatId);
  
  // On component mount, check if we've already marked this chat as having sent messages
  useEffect(() => {
    if (chatId) {
      const sessionKey = `chat-${chatId}-has-messages`;
      const hasMessages = sessionStorage.getItem(sessionKey) === 'true';
      
      if (hasMessages) {
        console.log(`Chat ${chatId} already has messages according to session storage`);
        setHasFirstMessageBeenSent(true);
      }
    }
  }, [chatId]);
  
  // Get AI response wrapper
  const getAIResponse = async (userMessage: string): Promise<string> => {
    setIsLoading(true);
    
    // Determine if this is the first message in the conversation
    const isFirstMessage = !hasFirstMessageBeenSent;
    if (!hasFirstMessageBeenSent) {
      setHasFirstMessageBeenSent(true);
      
      // Mark in session storage that this chat has messages
      if (chatId) {
        const sessionKey = `chat-${chatId}-has-messages`;
        sessionStorage.setItem(sessionKey, 'true');
        console.log(`Marked chat ${chatId} as having messages`);
      }
    }
    
    try {
      // Generate suggested actions based on the current context
      generateSuggestedActions(userMessage);
      
      return await fetchAIResponse(userMessage, messages, isFirstMessage);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Generate suggested actions based on the conversation context
  const generateSuggestedActions = (userMessage: string) => {
    // Simple rule-based suggestions
    const suggestions: string[] = [];
    
    // Check if user is asking about a specific topic
    if (userMessage.toLowerCase().includes('summarize')) {
      suggestions.push('Create a summary note');
    }
    
    if (userMessage.toLowerCase().includes('question') || 
        userMessage.toLowerCase().includes('quiz')) {
      suggestions.push('Generate quiz questions');
    }
    
    if (userMessage.toLowerCase().includes('plan') || 
        userMessage.toLowerCase().includes('outline')) {
      suggestions.push('Create detailed outline');
    }
    
    if (userMessage.toLowerCase().includes('example') || 
        userMessage.toLowerCase().includes('code')) {
      suggestions.push('Show code examples');
    }
    
    // If no specific suggestions, offer general ones
    if (suggestions.length === 0) {
      suggestions.push('Summarize this conversation');
      suggestions.push('Ask follow-up questions');
      suggestions.push('Create a to-do list');
    }
    
    // Limit to 3 suggestions
    setSuggestedActions(suggestions.slice(0, 3));
  };
  
  // Cancel ongoing streaming
  const cancelStreaming = () => {
    abortStreaming();
  };
  
  // Load existing messages if chatId is provided
  useEffect(() => {
    if (chatId) {
      const fetchMessages = async () => {
        setIsLoading(true);
        try {
          const loadedMessages = await loadMessages();
          
          if (loadedMessages.length > 0) {
            console.log(`Loaded ${loadedMessages.length} messages from database for chat ${chatId}`);
            setMessages(loadedMessages);
            setInitialMessageProcessed(true);
            
            // Mark that this chat has messages
            setHasFirstMessageBeenSent(true);
            const sessionKey = `chat-${chatId}-has-messages`;
            sessionStorage.setItem(sessionKey, 'true');
            
          } else if (initialMessage && !initialMessageProcessed) {
            console.log("No messages in DB but initialMessage exists:", initialMessage);
            
            // Add the user message to local state
            const userMsg = { role: 'user' as const, content: initialMessage };
            setMessages([userMsg]);
            setInitialMessageProcessed(true);
            
            // Generate AI response immediately for the first message
            const aiResponse = await getAIResponse(initialMessage);
            
            // Add AI response to local state
            const assistantMsg = { 
              role: 'assistant' as const, 
              content: aiResponse, 
              timestamp: new Date().toISOString() 
            };
            setMessages(prev => [...prev, assistantMsg]);
            
            // Save both messages to database
            await saveMessage(userMsg);
            await saveMessage(assistantMsg);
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
      
      fetchMessages();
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
        await saveMessage(userMessage);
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
      saveMessage(systemMessage);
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
      saveMessage(assistantMessage);
    }
  };
  
  return {
    messages: messages.filter(msg => !msg.isHidden), // Filter out hidden messages for UI
    isLoading,
    isStreaming,
    streamedResponse: currentStreamedText,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    getAIResponse,
    cancelStreaming,
    suggestedActions
  };
};

// Re-export types for easier imports
export type { ChatMessage } from './types';
