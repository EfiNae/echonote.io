
import { useRef, useEffect } from 'react';
import { BrainstormingChat as BrainstormingChatComponent } from "@/components/brainstorming/BrainstormingChat";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { useProjects } from "@/hooks/useProjects";
import EmptyChat from '@/components/brainstorming/EmptyChat';
import BrainstormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import { useBrainstormingState } from '@/hooks/useBrainstormingState';
import { toast } from "@/hooks/use-toast";

const BrainstormingContent = () => {
  const chatContentRef = useRef<HTMLDivElement>(null);
  
  const { 
    chats, 
    isLoading: isChatsLoading, 
    createChat, 
    deleteChat, 
    updateChat,
    moveToProject,
    isDeleting,
    refetch 
  } = useBrainstormingChats();
  
  const { 
    projects, 
    isLoading: isProjectsLoading,
    createProject,
    updateProject,
    deleteProject
  } = useProjects();
  
  // Get state from custom hook
  const {
    selectedChat,
    setSelectedChat,
    searchQuery,
    setSearchQuery,
    expandedProjects,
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
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat
  } = useBrainstormingState(chats, projects, createChat);

  // Effect to refetch chats when a new chat is created
  useEffect(() => {
    if (selectedChat) {
      // Make sure the selected chat exists in our chats array
      const foundChat = chats.find(c => c.id === selectedChat);
      if (!foundChat && !isCreating && refetch) {
        console.log("Selected chat not found in chats list, refetching...");
        refetch();
      }
    }
  }, [selectedChat, chats, isCreating, refetch]);
  
  // Effect to detect if a new chat was created but screen hasn't updated
  useEffect(() => {
    const checkNewChat = async () => {
      // If we're not in chat creation mode and don't have a selected chat,
      // but we have chats available, select the most recent one
      if (!isCreating && !selectedChat && chats.length > 0 && !isChatsLoading) {
        console.log("Auto-selecting most recent chat since no chat is selected");
        const sortedChats = [...chats].sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        
        if (sortedChats.length > 0) {
          console.log("Auto-selected chat:", sortedChats[0].id);
          setSelectedChat(sortedChats[0].id);
        }
      }
    };
    
    checkNewChat();
  }, [chats, selectedChat, isCreating, isChatsLoading, setSelectedChat]);

  // Handle project operations
  const handleCreateProject = async () => {
    try {
      await createProject("New Project");
    } catch (error) {
      console.error('Error creating project:', error);
      toast({
        title: "Error",
        description: "Failed to create project.",
        variant: "destructive",
      });
    }
  };

  const handleRenameProject = (id: string, title: string) => {
    setProjectToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRenameProject = () => {
    if (projectToRename && newTitle.trim()) {
      updateProject({ id: projectToRename.id, updates: { title: newTitle.trim() } });
      setProjectToRename(null);
    }
  };

  // Handle chat operations
  const handleRenameChat = (id: string, title: string) => {
    setChatToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRenameChat = () => {
    if (chatToRename && newTitle.trim()) {
      updateChat({ id: chatToRename.id, updates: { title: newTitle.trim() } });
      setChatToRename(null);
    }
  };

  const handleDeleteProject = (id: string) => {
    setProjectToDelete(id);
  };

  const confirmDeleteProject = () => {
    if (projectToDelete) {
      deleteProject(projectToDelete);
      setProjectToDelete(null);
    }
  };

  const handleDeleteChat = (id: string) => {
    setChatToDelete(id);
  };

  const confirmDeleteChat = async () => {
    if (chatToDelete) {
      if (selectedChat === chatToDelete) {
        setSelectedChat(null);
      }
      try {
        await deleteChat(chatToDelete);
        setChatToDelete(null);
      } catch (error) {
        console.error('Error deleting chat:', error);
      }
    }
  };

  const handleMoveChat = (chatId: string, projectId: string | null) => {
    moveToProject({ chatId, projectId });
  };

  // Create a function to handle sending a new message from the empty state
  const handleEmptyStateSendMessage = async (message: string) => {
    console.log("Empty state - sending message:", message);
    
    try {
      // Create a new chat with this message
      const chat = await handleSendNewMessage(message);
      
      if (chat && chat.id) {
        console.log("New chat created with ID:", chat.id);
        
        // Explicitly set the selected chat
        setSelectedChat(chat.id);
        
        // Force a refetch to update the chat list
        if (refetch) {
          setTimeout(() => {
            refetch();
          }, 300);
        }
      }
    } catch (error) {
      console.error("Error handling empty state message:", error);
      toast({
        title: "Error",
        description: "Failed to create new chat.",
        variant: "destructive",
      });
    }
  };

  // Find selected chat
  const currentChat = chats.find(chat => chat.id === selectedChat);
  const isLoading = isChatsLoading || isProjectsLoading;

  console.log('BrainstormingContent render:', { 
    selectedChat, 
    currentChat: currentChat ? currentChat.id : 'none',
    chatsLength: chats.length 
  });

  return (
    <>
      {/* Brainstorming sidebar component */}
      <BrainstormingSidebar
        projects={projects}
        chats={chats}
        isLoading={isLoading}
        selectedChat={selectedChat}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        expandedProjects={expandedProjects}
        toggleProjectExpanded={toggleProjectExpanded}
        handleCreateChat={handleCreateChat}
        handleCreateProject={handleCreateProject}
        handleSelectChat={handleSelectChat}
        handleRenameProject={handleRenameProject}
        handleDeleteProject={handleDeleteProject}
        handleRenameChat={handleRenameChat}
        handleDeleteChat={handleDeleteChat}
        handleMoveChat={handleMoveChat}
        isCreating={isCreating}
      />
      
      {/* Chat content area */}
      <div className="flex-1 flex flex-col animate-fade-in dark:bg-gray-900" ref={chatContentRef}>
        {selectedChat && currentChat ? (
          <BrainstormingChatComponent 
            key={`brainstorm-chat-${selectedChat}`}
            chatId={currentChat.id} 
            title={currentChat.title} 
            noteIds={currentChat.note_ids}
          />
        ) : (
          <EmptyChat
            onSendMessage={handleEmptyStateSendMessage}
            isLoading={isCreating}
            setInputValue={setNewChatInput}
            inputValue={newChatInput}
          />
        )}
      </div>

      {/* All dialogs */}
      <BrainstormingDialogs
        projectToRename={projectToRename}
        setProjectToRename={setProjectToRename}
        newTitle={newTitle}
        setNewTitle={setNewTitle}
        confirmRenameProject={confirmRenameProject}
        
        chatToRename={chatToRename}
        setChatToRename={setChatToRename}
        confirmRenameChat={confirmRenameChat}
        
        projectToDelete={projectToDelete}
        setProjectToDelete={setProjectToDelete}
        confirmDeleteProject={confirmDeleteProject}
        
        chatToDelete={chatToDelete}
        setChatToDelete={setChatToDelete}
        confirmDeleteChat={confirmDeleteChat}
      />
    </>
  );
};

export default BrainstormingContent;
