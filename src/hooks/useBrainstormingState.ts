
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
  const [viewState, setViewState] = useState<'empty' | 'chat'>('empty');
  const forceUpdateKey = useRef(0);

  // Debug log for monitoring state changes
  useEffect(() => {
    console.log("[DEBUG] View state changed to:", viewState);
    console.log("[DEBUG] Selected chat ID:", selectedChat);
  }, [viewState, selectedChat]);

  // Set viewState based on selected chat
  useEffect(() => {
    if (selectedChat) {
      console.log("[DEBUG] Setting view to chat because selectedChat exists:", selectedChat);
      setViewState('chat');
    } else {
      console.log("[DEBUG] Setting view to empty because selectedChat is null");
      setViewState('empty');
    }
  }, [selectedChat]);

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
    console.log("[DEBUG] Starting handleCreateChat with message:", initialMessage);
    setIsCreating(true);
    
    try {
      const title = initialMessage 
        ? initialMessage.substring(0, 30) + (initialMessage.length > 30 ? "..." : "")
        : "New Brainstorm";
        
      console.log("[DEBUG] Creating chat with title:", title);
      const newChat = await createChat({ title });
      
      if (newChat && newChat.id) {
        console.log("[DEBUG] Chat created successfully with ID:", newChat.id);
        
        // Set the selected chat and view state in a single batch
        setSelectedChat(newChat.id);
        setViewState('chat');
        setNewChatInput('');
        
        // Force component update
        forceUpdateKey.current += 1;
        
        console.log("[DEBUG] State updated. viewState=chat, selectedChat=", newChat.id);
        
        // Set the initial message for the chat if provided
        if (initialMessage) {
          setInitialChatMessage(initialMessage);
          console.log("[DEBUG] Initial message set:", initialMessage);
        }
        
        return newChat;
      }
      
      console.log("[DEBUG] Chat creation failed - no newChat or no newChat.id");
      return null;
    } catch (error) {
      console.error('[DEBUG] Error creating chat:', error);
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendNewMessage = async (message: string) => {
    if (!message.trim() || isCreating) return;
    
    console.log("[DEBUG] Starting handleSendNewMessage with:", message);
    setIsCreating(true);
    
    try {
      // Create a new chat with the message as the title
      const newChat = await createChat({ 
        title: message.substring(0, 30) + (message.length > 30 ? "..." : "")
      });
      
      // Set this chat as selected
      if (newChat && newChat.id) {
        console.log("[DEBUG] New chat created with ID:", newChat.id);
        
        // CRITICAL: Set BOTH state variables that control rendering
        console.log("[DEBUG] Setting view state to chat");
        setViewState('chat');
        
        console.log("[DEBUG] Setting selected chat to:", newChat.id);
        setSelectedChat(newChat.id);
        
        // Store the initial message to be displayed in the chat
        setInitialChatMessage(message);
        setNewChatInput('');
        
        // Force component update
        forceUpdateKey.current += 1;
        
        // Safety fallback: Direct DOM manipulation if all else fails
        setTimeout(() => {
          const emptyState = document.querySelector('.chat-messages');
          if (emptyState) {
            console.log("[DEBUG] Forcing chat messages element visibility");
          }
        }, 50);
      } else {
        console.log("[DEBUG] Failed to create chat - missing newChat.id");
      }
    } catch (error) {
      console.error('[DEBUG] Error creating chat:', error);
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
    console.log("[DEBUG] Selecting existing chat:", chat.id);
    setSelectedChat(chat.id);
    setViewState('chat');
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
    viewState,
    setViewState,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat,
    forceUpdateKey
  };
}
