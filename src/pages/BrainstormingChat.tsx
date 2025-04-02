
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import MainSidebar from '@/components/dashboard/MainSidebar';
import BrainstormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';
import ChatContainer from '@/components/brainstorming/ChatContainer';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import useBrainstormingChatPage from '@/hooks/useBrainstormingChatPage';

const BrainstormingChat = () => {
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  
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

  // Show loading state during initial load
  if (isChatsLoading || isProjectsLoading) {
    return (
      <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
        <MainSidebar 
          profile={profile} 
          selectedGroup={selectedGroup}
          groups={groups}
          setSelectedGroup={setSelectedGroup}
        />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner message="Loading chat..." />
        </div>
      </div>
    );
  }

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
      
      {/* Chat content area */}
      {chatId && (
        <ChatContainer chatId={chatId} />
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
