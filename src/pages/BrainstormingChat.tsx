
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import UnifiedSidebar from '@/components/shared/UnifiedSidebar';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import ChatContainer from '@/components/brainstorming/ChatContainer';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import useBrainstormingChatPage from '@/hooks/useBrainstormingChatPage';
import { useIsMobile } from '@/hooks/use-mobile';
import { useState, useEffect, useCallback, memo, useMemo } from 'react';
import { Sheet, SheetContent } from '@/components/ui/sheet';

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
  
  // Use memoization to prevent unnecessary re-renders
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

  // Memoize the callback for selecting chat to prevent re-renders
  const onSelectChat = useCallback((chat) => {
    console.log('[BrainstormingChat] Selecting chat:', chat.id);
    handleSelectChat(chat);
    if (isMobile) {
      setShowSidebar(false);
    }
  }, [handleSelectChat, isMobile]);

  // Memoize the toggle sidebar function to prevent re-renders
  const toggleSidebar = useCallback(() => {
    setShowSidebar(prev => !prev);
  }, []);

  // Memoize dialogs component to prevent re-renders
  const dialogsComponent = useMemo(() => (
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
  ), [
    projectToRename, setProjectToRename, newTitle, setNewTitle, confirmRenameProject,
    chatToRename, setChatToRename, confirmRenameChat,
    projectToDelete, setProjectToDelete, confirmDeleteProject,
    chatToDelete, setChatToDelete, confirmDeleteChat
  ]);

  // Show loading state during initial load
  if (isChatsLoading || isProjectsLoading) {
    return (
      <div className="flex h-screen bg-background">
        {!isMobile && (
          <UnifiedSidebar
            profile={profile}
            selectedGroup={selectedGroup}
            groups={groups}
            setSelectedGroup={setSelectedGroup}
            projects={projects}
            chats={chats}
            isChatsLoading={true}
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
      <div className="flex flex-col h-screen bg-background overflow-hidden">
        {/* Chat content area */}
        {chatId && (
          <div className="flex-1 flex flex-col pb-16">
            <MemoizedChatContainer chatId={chatId} key={chatId} />
          </div>
        )}

        {/* Floating button to show sidebar */}
        <Sheet open={showSidebar} onOpenChange={setShowSidebar}>
          <button
            onClick={toggleSidebar}
            className="fixed bottom-20 right-4 z-20 bg-primary text-primary-foreground p-3 rounded-full shadow-lg hover:bg-primary-hover transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <SheetContent side="left" className="w-[250px] p-0">
            <UnifiedSidebar
              profile={profile}
              selectedGroup={selectedGroup}
              groups={groups}
              setSelectedGroup={setSelectedGroup}
              projects={projects}
              chats={chats}
              isChatsLoading={false}
              selectedChat={chatId || null}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              expandedProjects={expandedProjects}
              toggleProjectExpanded={toggleProjectExpanded}
              handleCreateChat={handleCreateChat}
              handleCreateProject={handleCreateProject}
              handleSelectChat={(chat) => {
                onSelectChat(chat);
                setShowSidebar(false);
              }}
              handleRenameProject={handleRenameProject}
              handleDeleteProject={handleDeleteProject}
              handleRenameChat={handleRenameChat}
              handleDeleteChat={handleDeleteChat}
              handleMoveChat={handleMoveChat}
              isCreating={false}
              isMobileSheet={true}
              onClose={() => setShowSidebar(false)}
            />
          </SheetContent>
        </Sheet>

        {/* Dialogs */}
        {dialogsComponent}
      </div>
    );
  }

  // Desktop layout
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Unified Sidebar */}
      <UnifiedSidebar
        profile={profile}
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
        projects={projects}
        chats={chats}
        isChatsLoading={false}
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
      {dialogsComponent}
    </div>
  );
};

export default BrainstormingChat;
