
import { useState, useEffect } from 'react';
import { BrainstormingChat } from "@/components/brainstorming/BrainstormingChat";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { useProjects } from "@/hooks/useProjects";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import EmptyChat from '@/components/brainstorming/EmptyChat';
import { useBrainstormingState } from '@/hooks/useBrainstormingState';
import BrainstormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import { useNavigate } from 'react-router-dom';
import MainSidebar from '@/components/dashboard/MainSidebar';
import GlobalHeader from '@/components/layout/GlobalHeader';

const Brainstorming = () => {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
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
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('all');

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
    chatContentRef,
    newChatInput,
    setNewChatInput,
    initialChatMessage,
    isCreating,
    viewState,
    setViewState,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat,
    forceUpdateKey
  } = useBrainstormingState(chats, projects, createChat);

  // Debug state and re-rendering
  useEffect(() => {
    console.log("[DEBUG] Brainstorming render - viewState:", viewState, "selectedChat:", selectedChat);
  }, [viewState, selectedChat]);

  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        navigate("/auth");
      } else {
        setIsAuthenticated(true);
      }
      setAuthChecking(false);
    };
    
    checkAuth();
  }, [navigate]);

  const handleCreateProject = async () => {
    try {
      await createProject("New Project");
    } catch (error) {
      console.error('Error creating project:', error);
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

  // Find selected chat
  const currentChat = chats.find(chat => chat.id === selectedChat);
  
  // Debug log to verify currentChat is found
  useEffect(() => {
    if (selectedChat) {
      console.log("[DEBUG] Looking for chat with ID:", selectedChat);
      console.log("[DEBUG] Current chat found?", !!currentChat);
      if (!currentChat) {
        console.log("[DEBUG] Available chats:", chats.map(c => c.id));
      }
    }
  }, [selectedChat, currentChat, chats]);

  // Show loading state while checking authentication
  if (authChecking) {
    return <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>;
  }

  const isLoading = isChatsLoading || isProjectsLoading;

  // Force key to re-render on view state changes
  const renderKey = `brainstorming-${viewState}-${selectedChat}-${forceUpdateKey.current}`;

  // Authenticated users will see the brainstorming interface
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden" key={renderKey}>
      {/* Main EchoNote Sidebar */}
      <MainSidebar 
        profile={profile} 
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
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
      
      {/* Global Header for theme toggle (only on main brainstorming page) */}
      <GlobalHeader />
      
      {/* Chat content area - explicitly keyed for re-rendering */}
      <div 
        className="flex-1 flex flex-col animate-fade-in dark:bg-gray-900" 
        ref={chatContentRef}
      >
        {/* Use this line instead of just a console.log which returns void */}
        {console.log("[DEBUG] Rendering main content - viewState:", viewState, "currentChat:", !!currentChat) || null}
        
        {viewState === 'chat' && currentChat ? (
          <BrainstormingChat 
            key={`chat-${currentChat.id}`}
            chatId={currentChat.id} 
            title={currentChat.title} 
            initialMessage={initialChatMessage}
            noteIds={currentChat.note_ids}
          />
        ) : (
          <EmptyChat
            key="empty-chat"
            onSendMessage={async (message) => {
              console.log("[DEBUG] EmptyChat onSendMessage called with:", message);
              await handleSendNewMessage(message);
            }}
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
    </div>
  );
};

export default Brainstorming;
