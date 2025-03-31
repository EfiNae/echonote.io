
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
  const [newChatInput, setNewChatInput] = useState('');
  const [initialChatMessage, setInitialChatMessage] = useState<string | undefined>(undefined);
  const [isCreating, setIsCreating] = useState(false);
  const [chatCreated, setChatCreated] = useState<BrainstormingChat | null>(null);
  const didSetSelectedChat = useRef(false);
  const previousSelectedChat = useRef<string | null>(null);

  // Effect to automatically select newly created chat
  useEffect(() => {
    if (chatCreated && chatCreated.id) {
      console.log("Chat created effect - setting selected chat:", chatCreated.id);
      setSelectedChat(chatCreated.id);
      previousSelectedChat.current = chatCreated.id;
      didSetSelectedChat.current = true;
      setChatCreated(null); // Reset for next use
    }
  }, [chatCreated]);

  // Track selected chat changes
  useEffect(() => {
    if (selectedChat && selectedChat !== previousSelectedChat.current) {
      console.log("Selected chat changed to:", selectedChat);
      previousSelectedChat.current = selectedChat;
      didSetSelectedChat.current = true;
      // Clear any initial message when chat selection changes
      setInitialChatMessage(undefined);
    }
  }, [selectedChat]);

  // If the selected chat is deleted, clear the selection
  useEffect(() => {
    if (selectedChat && !chats.find(chat => chat.id === selectedChat)) {
      console.log("Selected chat not found in chats list, clearing selection");
      setSelectedChat(null);
      previousSelectedChat.current = null;
    }
  }, [chats, selectedChat]);

  const handleCreateChat = async (initialMessage?: string) => {
    setIsCreating(true);
    console.log("Creating chat with initial message:", initialMessage || "none");
    
    try {
      const title = initialMessage 
        ? initialMessage.substring(0, 30) + (initialMessage.length > 30 ? "..." : "")
        : "New Brainstorm";
        
      const newChat = await createChat({ title });
      
      if (newChat && newChat.id) {
        console.log("Chat created successfully with ID:", newChat.id);
        
        // Store the newly created chat and set it as selected
        setChatCreated(newChat);
        setNewChatInput('');
        
        // Set the initial message for the chat if provided
        if (initialMessage) {
          setInitialChatMessage(initialMessage);
          console.log("Set initial chat message:", initialMessage);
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
    if (!message.trim() || isCreating) return null;
    console.log("Sending new message to create chat:", message);
    
    try {
      setIsCreating(true);
      
      // Create a new chat with the message as the title
      const newChat = await createChat({ 
        title: message.substring(0, 30) + (message.length > 30 ? "..." : "")
      });
      
      // Set this chat as selected and store initial message
      if (newChat && newChat.id) {
        console.log("Created new chat from message with ID:", newChat.id);
        setChatCreated(newChat);
        setInitialChatMessage(message);
        setNewChatInput('');
        
        return newChat;
      }
      return null;
    } catch (error) {
      console.error('Error creating chat from message:', error);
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
    previousSelectedChat.current = chat.id;
    // Clear any initial message when explicitly selecting a chat
    setInitialChatMessage(undefined);
    didSetSelectedChat.current = true;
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
    chatCreated,
    didSelectChat: didSetSelectedChat,
    previousSelectedChat
  };
}
