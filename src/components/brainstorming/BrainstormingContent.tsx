
import { useRef, useEffect } from 'react';
import { BrainstormingChat } from "@/components/brainstorming/BrainstormingChat";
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
    isDeleting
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
    initialChatMessage,
    isCreating,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat
  } = useBrainstormingState(chats, projects, createChat);

  // Scroll to bottom when a new chat is selected
  useEffect(() => {
    if (selectedChat && chatContentRef.current) {
      const messagesContainer = chatContentRef.current.querySelector('.messages-container');
      if (messagesContainer) {
        setTimeout(() => {
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, 100);
      }
    }
  }, [selectedChat]);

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
      const newChat = await handleSendNewMessage(message);
      
      if (newChat && newChat.id) {
        console.log("Created chat from empty state with ID:", newChat.id);
        // The chat will be automatically selected in the useBrainstormingState hook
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
    initialMessage: initialChatMessage,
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
        handleCreateChat={() => handleCreateChat()}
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
          <BrainstormingChat 
            key={`brainstorm-chat-${selectedChat}`}
            chatId={currentChat.id} 
            title={currentChat.title} 
            initialMessage={initialChatMessage}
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
