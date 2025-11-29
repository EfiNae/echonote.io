import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { useProjects } from "@/hooks/useProjects";
import { supabase } from '@/integrations/supabase/client';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import EmptyChat from '@/components/brainstorming/EmptyChat';
import { useBrainstormingState } from '@/hooks/useBrainstormingState';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import UnifiedSidebar from '@/components/shared/UnifiedSidebar';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { useIsMobile } from '@/hooks/use-mobile';
import { Menu, X } from 'lucide-react';

const Brainstorming = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const isMobile = useIsMobile();
  
  const { 
    chats, 
    isLoading: isChatsLoading, 
    createChat, 
    deleteChat, 
    updateChat,
    moveToProject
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
  const [showSidebar, setShowSidebar] = useState(!isMobile);

  // We'll check if we're on the main brainstorming page
  const isMainBrainstormingPage = location.pathname === '/brainstorming';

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
    isLoading: isStateLoading,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat
  } = useBrainstormingState(chats, projects, createChat);

  // Toggle sidebar visibility on mobile
  const toggleSidebar = () => {
    setShowSidebar(prev => !prev);
  };

  // On mobile, default to not showing sidebar on initial load
  useEffect(() => {
    if (isMobile) {
      setShowSidebar(false);
    } else {
      setShowSidebar(true);
    }
  }, [isMobile]);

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
      try {
        // If we're deleting the currently selected chat, clear the selection
        if (selectedChat === chatToDelete) {
          setSelectedChat(null);
        }
        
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

  // Show loading state while checking authentication
  if (authChecking) {
    return <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>;
  }

  const isLoading = isChatsLoading || isProjectsLoading || isStateLoading;

  // Different layout for mobile vs desktop
  if (isMobile) {
    return (
      <div className="flex flex-col h-screen bg-background overflow-hidden">
        {/* Mobile view - conditionally show sidebar or content */}
        {showSidebar && isMainBrainstormingPage ? (
          <div className="flex-1 overflow-hidden">
            <UnifiedSidebar
              profile={profile}
              selectedGroup={selectedGroup}
              groups={groups}
              setSelectedGroup={setSelectedGroup}
              projects={projects}
              chats={chats}
              isChatsLoading={isLoading}
              selectedChat={selectedChat}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              expandedProjects={expandedProjects}
              toggleProjectExpanded={toggleProjectExpanded}
              handleCreateChat={handleCreateChat}
              handleCreateProject={handleCreateProject}
              handleSelectChat={(chat) => {
                handleSelectChat(chat);
                setShowSidebar(false); // Hide sidebar after selecting a chat
              }}
              handleRenameProject={handleRenameProject}
              handleDeleteProject={handleDeleteProject}
              handleRenameChat={handleRenameChat}
              handleDeleteChat={handleDeleteChat}
              handleMoveChat={handleMoveChat}
              isCreating={isCreating}
              isMobileSheet={true}
              onClose={toggleSidebar}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col animate-fade-in bg-background pb-16" ref={chatContentRef}>
            {isMainBrainstormingPage && (
              <EmptyChat
                onSendMessage={handleSendNewMessage}
                isLoading={isCreating}
                setInputValue={setNewChatInput}
                inputValue={newChatInput}
                onToggleSidebar={toggleSidebar}
              />
            )}
          </div>
        )}

        {/* Floating action button for showing sidebar (only when hidden) */}
        {isMainBrainstormingPage && !showSidebar && (
          <button 
            onClick={toggleSidebar} 
            className="fixed bottom-20 right-4 z-20 bg-primary text-primary-foreground p-3 rounded-full shadow-lg hover:bg-primary-hover transition-colors"
          >
            <Menu className="h-6 w-6" />
          </button>
        )}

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
  }

  // Desktop layout
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Unified Sidebar - combines navigation and chat list */}
      <UnifiedSidebar
        profile={profile}
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
        projects={projects}
        chats={chats}
        isChatsLoading={isLoading}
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

      {/* Chat content area - Only show the empty chat if we're on the main brainstorming page */}
      <div className="flex-1 flex flex-col animate-fade-in bg-background" ref={chatContentRef}>
        {isMainBrainstormingPage && (
          <EmptyChat
            onSendMessage={handleSendNewMessage}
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
