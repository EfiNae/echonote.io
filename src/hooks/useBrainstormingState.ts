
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
  const [chatCreated, setChatCreated] = useState<BrainstormingChat | null>(null);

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

  // Effect to automatically select newly created chat
  useEffect(() => {
    if (chatCreated && chatCreated.id) {
      console.log("Chat created, setting selected chat:", chatCreated.id);
      setSelectedChat(chatCreated.id);
      setChatCreated(null); // Reset for next use
    }
  }, [chatCreated]);

  const handleCreateChat = async (initialMessage?: string) => {
    setIsCreating(true);
    try {
      const title = initialMessage 
        ? initialMessage.substring(0, 30) + (initialMessage.length > 30 ? "..." : "")
        : "New Brainstorm";
        
      const newChat = await createChat({ title });
      
      if (newChat && newChat.id) {
        // Store the newly created chat
        setChatCreated(newChat);
        setNewChatInput('');
        
        // Set the initial message for the chat if provided
        if (initialMessage) {
          setInitialChatMessage(initialMessage);
        }
        
        console.log("Created new chat with ID:", newChat.id);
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
    if (!message.trim() || isCreating) return null;
    
    try {
      setIsCreating(true);
      
      // Create a new chat with the message as the title
      const newChat = await createChat({ 
        title: message.substring(0, 30) + (message.length > 30 ? "..." : "")
      });
      
      // Set this chat as selected and store initial message
      if (newChat && newChat.id) {
        setChatCreated(newChat);
        setInitialChatMessage(message);
        setNewChatInput('');
        
        console.log("Created new chat from message with ID:", newChat.id);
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
    console.log("Manually selecting chat:", chat.id);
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
    handleSelectChat,
    chatCreated
  };
}
