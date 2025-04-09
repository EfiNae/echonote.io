
import { useState, useRef } from 'react';

export function useInitialChatState() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [newChatInput, setNewChatInput] = useState('');
  const [initialChatMessage, setInitialChatMessage] = useState<string | undefined>(undefined);
  const chatContentRef = useRef<HTMLDivElement>(null);

  return {
    selectedChat,
    setSelectedChat,
    searchQuery,
    setSearchQuery,
    isCreating,
    setIsCreating,
    isLoading,
    setIsLoading,
    newChatInput,
    setNewChatInput,
    initialChatMessage,
    setInitialChatMessage,
    chatContentRef
  };
}
