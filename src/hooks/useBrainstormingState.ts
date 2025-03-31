
import { useState, useEffect, useRef, useCallback } from 'react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import { createChatWithFirstMessage } from '@/services/chatMessageService';
import { toast } from '@/hooks/use-toast';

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
  const [isCreating, setIsCreating] = useState(false);
  const [chatCreated, setChatCreated] = useState<BrainstormingChat | null>(null);
  const didSetSelectedChat = useRef(false);
  const previousSelectedChat = useRef<string | null>(null);

  console.log("useBrainstormingState render:", {
    selectedChat,
    previousSelectedChat: previousSelectedChat.current,
    chatCreated: chatCreated?.id,
    isCreating,
    didSetSelectedChat: didSetSelectedChat.current,
    chatCount: chats.length
  });

  // Reset chat selection
  const resetChatSelection = useCallback(() => {
    console.log("Resetting chat selection");
    setSelectedChat(null);
    previousSelectedChat.current = null;
    didSetSelectedChat.current = false;
  }, []);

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

  const handleCreateChat = async () => {
    console.log("Starting handleCreateChat");
    setIsCreating(true);
    
    try {
      // Create a new chat with a default title
      console.log("Creating empty chat...");
      const newChat = await createChat({ title: "Untitled Chat" });
      
      if (newChat && newChat.id) {
        console.log("Chat created successfully with ID:", newChat.id);
        
        // Store the newly created chat and set it as selected
        setChatCreated(newChat);
        setNewChatInput('');
        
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
    if (!message.trim() || isCreating) {
      console.log("Skipping empty message or already creating:", { message, isCreating });
      return null;
    }
    
    console.log("Starting handleSendNewMessage with:", message);
    
    try {
      setIsCreating(true);
      
      // Create a new chat with first message
      console.log("Creating chat with first message...");
      const { chat } = await createChatWithFirstMessage(message);
      
      // Set this chat as selected
      if (chat && chat.id) {
        console.log("Created new chat from message with ID:", chat.id);
        setChatCreated(chat);
        setNewChatInput('');
        
        return chat;
      }
      return null;
    } catch (error) {
      console.error('Error creating chat from message:', error);
      toast({
        title: "Error",
        description: "Failed to create a new chat. Please try again.",
        variant: "destructive",
      });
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
    isCreating,
    setIsCreating,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat,
    chatCreated,
    didSelectChat: didSetSelectedChat,
    previousSelectedChat,
    resetChatSelection
  };
}
