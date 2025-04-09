
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainstormingChat } from '@/services/brainstormingService';

export function useChatSelection() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [initialChatMessage, setInitialChatMessage] = useState<string | undefined>(undefined);

  const handleSelectChat = (chat: BrainstormingChat) => {
    if (chat.id === selectedChat) return; // Don't reload if it's the same chat
    
    setIsLoading(true);
    console.log(`Selecting chat: ${chat.id}`);
    
    // Navigate to the chat page instead of just setting state
    navigate(`/brainstorming/${chat.id}`);
    setSelectedChat(chat.id);
    
    // Clear any initial message when explicitly selecting a chat
    setInitialChatMessage(undefined);
    
    // Set loading to false after a short delay to allow for navigation
    setTimeout(() => {
      setIsLoading(false);
    }, 300);
  };

  return {
    isLoading,
    setIsLoading,
    selectedChat,
    setSelectedChat,
    initialChatMessage,
    setInitialChatMessage,
    handleSelectChat
  };
}
