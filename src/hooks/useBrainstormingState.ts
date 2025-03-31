
import { useState, useEffect, useRef } from 'react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';

export function useBrainstormingState(
  chats: BrainstormingChat[],
  projects: BrainstormingProject[],
  createChat: (params: { title?: string, projectId?: string }) => Promise<BrainstormingChat>,
) {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set(projects.map(p => p.id)));
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  const chatContentRef = useRef<HTMLDivElement>(null);
  const [newChatInput, setNewChatInput] = useState('');
  const [initialChatMessage, setInitialChatMessage] = useState<string | undefined>(undefined);
  const [isCreating, setIsCreating] = useState(false);

  // Scroll chat to bottom when selecting a new chat
  useEffect(() => {
    if (selectedChat && chatContentRef.current) {
      const scrollElement = chatContentRef.current.querySelector('.chat-messages');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [selectedChat]);

  // If the selected chat is deleted, clear the selection
  useEffect(() => {
    if (selectedChat && !chats.find(chat => chat.id === selectedChat)) {
      setSelectedChat(null);
    }
  }, [chats, selectedChat]);

  const handleCreateChat = async (initialMessage?: string) => {
    setIsCreating(true);
    try {
      const title = initialMessage 
        ? initialMessage.substring(0, 30) + (initialMessage.length > 30 ? "..." : "")
        : "New Brainstorm";
        
      const newChat = await createChat({ title });
      
      if (newChat && newChat.id) {
        // Immediately set this chat as active
        setSelectedChat(newChat.id);
        setNewChatInput('');
        
        // Set the initial message for the chat if provided
        if (initialMessage) {
          setInitialChatMessage(initialMessage);
        }
        
        return newChat;
      }
      return null;
    } catch (error) {
      console.error('Error creating chat:', error);
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendNewMessage = async (message: string) => {
    if (!message.trim() || isCreating) return;
    
    try {
      setIsCreating(true);
      
      // Create a new chat with the message as the title
      const newChat = await createChat({ 
        title: message.substring(0, 30) + (message.length > 30 ? "..." : "")
      });
      
      // Set this chat as selected and store initial message
      if (newChat && newChat.id) {
        setSelectedChat(newChat.id);
        setInitialChatMessage(message);
        setNewChatInput('');
        
        // Ensure the UI updates to show the new chat immediately
        return newChat;
      }
    } catch (error) {
      console.error('Error creating chat:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const toggleProjectExpanded = (projectId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const handleSelectChat = (chat: BrainstormingChat) => {
    setSelectedChat(chat.id);
    // Clear any initial message when explicitly selecting a chat
    setInitialChatMessage(undefined);
  };

  return {
    selectedChat,
    setSelectedChat,
    searchQuery,
    setSearchQuery,
    expandedProjects,
    setExpandedProjects,
    projectToRename,
    setProjectToRename,
    newTitle,
    setNewTitle,
    projectToDelete,
    setProjectToDelete,
    chatToRename,
    setChatToRename,
    chatToDelete,
    setChatToDelete,
    chatContentRef,
    newChatInput,
    setNewChatInput,
    initialChatMessage,
    setInitialChatMessage,
    isCreating,
    setIsCreating,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat
  };
}
