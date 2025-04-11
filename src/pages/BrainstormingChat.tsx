
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import MainSidebar from '@/components/dashboard/MainSidebar';
import BrainstormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import ChatContainer from '@/components/brainstorming/ChatContainer';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import useBrainstormingChatPage from '@/hooks/useBrainstormingChatPage';
import { useIsMobile } from '@/hooks/use-mobile';
import { useState, useEffect, useCallback, memo } from 'react';

// Memoize the ChatContainer to avoid unnecessary re-renders
const MemoizedChatContainer = memo(ChatContainer);

const BrainstormingChat = () => {
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const isMobile = useIsMobile();
  const [showSidebar, setShowSidebar] = useState(!isMobile);
  
  useEffect(() => {
    setShowSidebar(!isMobile);
  }, [isMobile]);
  
  const {
    chatId,
    selectedGroup,
    setSelectedGroup,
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
    isChatsLoading,
    isProjectsLoading,
    chats,
    projects,
    toggleProjectExpanded,
    handleCreateProject,
    handleRenameProject,
    confirmRenameProject,
    handleDeleteProject,
    confirmDeleteProject,
    handleRenameChat,
    confirmRenameChat,
    handleDeleteChat,
    confirmDeleteChat,
    handleMoveChat,
    handleSelectChat,
    handleCreateChat
  } = useBrainstormingChatPage();

  // Callback for selecting chat that closes sidebar on mobile
  const onSelectChat = useCallback((chat) => {
    handleSelectChat(chat);
    if (isMobile) {
      setShowSidebar(false);
    }
  }, [handleSelectChat, isMobile]);

  // Toggle sidebar visibility on mobile
  const toggleSidebar = useCallback(() => {
    setShowSidebar(prev => !prev);
  }, []);

  // Show loading state during initial load
  if (isChatsLoading || isProjectsLoading) {
    return (
      <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
        {!isMobile && (
          <MainSidebar 
            profile={profile} 
            selectedGroup={selectedGroup}
            groups={groups}
            setSelectedGroup={setSelectedGroup}
          />
        )}
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner message="Loading chat..." />
        </div>
      </div>
    );
  }

  // Mobile layout
  if (isMobile) {
    return (
      <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
        {showSidebar ? (
          <div className="flex-1 overflow-hidden">
            <BrainstormingSidebar
              projects={projects}
              chats={chats}
              isLoading={false}
              selectedChat={chatId || null}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              expandedProjects={expandedProjects}
              toggleProjectExpanded={toggleProjectExpanded}
              handleCreateChat={handleCreateChat}
              handleCreateProject={handleCreateProject}
              handleSelectChat={onSelectChat}
              handleRenameProject={handleRenameProject}
              handleDeleteProject={handleDeleteProject}
              handleRenameChat={handleRenameChat}
              handleDeleteChat={handleDeleteChat}
              handleMoveChat={handleMoveChat}
              isCreating={false}
            />
          </div>
        ) : (
          <>
            {/* Chat content area */}
            {chatId && (
              <div className="flex-1 flex flex-col pb-16">
                <MemoizedChatContainer chatId={chatId} key={chatId} />
              </div>
            )}
            
            {/* Floating button to show sidebar */}
            <button 
              onClick={toggleSidebar} 
              className="fixed bottom-20 right-4 z-20 bg-indigo-600 text-white p-3 rounded-full shadow-lg"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </>
        )}
        
        {/* Dialogs */}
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
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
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
        isLoading={false}
        selectedChat={chatId || null}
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
        isCreating={false}
      />
      
      {/* Chat content area - using key to force remount when chat changes */}
      {chatId && (
        <MemoizedChatContainer chatId={chatId} key={chatId} />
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
};

export default BrainstormingChat;
