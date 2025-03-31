
import { useRef, useEffect } from 'react';
import { BrainstormingChat as BrainstormingChatComponent } from "@/components/brainstorming/BrainstormingChat";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { useProjects } from "@/hooks/useProjects";
import EmptyChat from '@/components/brainstorming/EmptyChat';
import BrainstormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import { useBrainstormingState } from '@/hooks/useBrainstormingState';
import { toast } from "@/hooks/use-toast";

interface BrainstormingContentProps {
  resetView?: boolean;
}

const BrainstormingContent = ({ resetView = false }: BrainstormingContentProps) => {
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
    handleSelectChat,
    resetChatSelection
  } = useBrainstormingState(chats, projects, createChat);

  console.log("BrainstormingContent render:", { 
    resetView, 
    selectedChat, 
    chatCount: chats.length, 
    isCreating 
  });

  // Effect to handle resetView prop - clear selected chat when true
  useEffect(() => {
    if (resetView) {
      console.log("Resetting view due to resetView prop = true");
      resetChatSelection();
    }
  }, [resetView, resetChatSelection]);
  
  // Effect to refetch chats when a new chat is created
  useEffect(() => {
    if (selectedChat) {
      // Make sure the selected chat exists in our chats array
      const foundChat = chats.find(c => c.id === selectedChat);
      if (!foundChat) {
        console.log("Selected chat not found in chats list, refetching...");
        refetch();
      }
    }
  }, [selectedChat, chats, refetch]);

  // Handle project operations
  const handleCreateProject = async () => {
    try {
      console.log("Creating new project");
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
      console.log("About to call handleSendNewMessage");
      const chat = await handleSendNewMessage(message);
      
      if (chat && chat.id) {
        console.log("New chat created with ID:", chat.id);
        
        // Explicitly set the selected chat
        setSelectedChat(chat.id);
        console.log("Selected chat set to:", chat.id);
        
        // Force a refetch to update the chat list
        console.log("Triggering refetch after new chat creation");
        refetch();
      } else {
        console.log("No chat returned from handleSendNewMessage");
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
