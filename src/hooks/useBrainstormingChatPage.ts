
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useProjectManagement } from '@/hooks/brainstorming/useProjectManagement';
import { useChatManagement } from '@/hooks/brainstorming/useChatManagement';

export const useBrainstormingChatPage = () => {
  const { chatId } = useParams<{ chatId: string }>();
  
  // State variables
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Use more focused hooks for project and chat management
  const projectManagement = useProjectManagement();
  const chatManagement = useChatManagement(chatId);

  return {
    chatId,
    selectedGroup,
    setSelectedGroup,
    searchQuery,
    setSearchQuery,
    
    // Project management
    expandedProjects: projectManagement.expandedProjects,
    projectToRename: projectManagement.projectToRename,
    setProjectToRename: projectManagement.setProjectToRename,
    newTitle: projectManagement.newTitle || chatManagement.newTitle, // Share between hooks
    setNewTitle: (title: string) => {
      if (projectManagement.projectToRename) {
        projectManagement.setNewTitle(title);
      } else if (chatManagement.chatToRename) {
        chatManagement.setNewTitle(title);
      }
    },
    projectToDelete: projectManagement.projectToDelete,
    setProjectToDelete: projectManagement.setProjectToDelete,
    toggleProjectExpanded: projectManagement.toggleProjectExpanded,
    handleCreateProject: projectManagement.handleCreateProject,
    handleRenameProject: projectManagement.handleRenameProject,
    confirmRenameProject: projectManagement.confirmRenameProject,
    handleDeleteProject: projectManagement.handleDeleteProject,
    confirmDeleteProject: projectManagement.confirmDeleteProject,
    projects: projectManagement.projects,
    isProjectsLoading: projectManagement.isProjectsLoading,
    
    // Chat management
    chatToRename: chatManagement.chatToRename,
    setChatToRename: chatManagement.setChatToRename,
    chatToDelete: chatManagement.chatToDelete, 
    setChatToDelete: chatManagement.setChatToDelete,
    chats: chatManagement.chats,
    isChatsLoading: chatManagement.isChatsLoading,
    handleCreateChat: chatManagement.handleCreateChat,
    handleRenameChat: chatManagement.handleRenameChat,
    confirmRenameChat: chatManagement.confirmRenameChat,
    handleDeleteChat: chatManagement.handleDeleteChat,
    confirmDeleteChat: chatManagement.confirmDeleteChat,
    handleMoveChat: chatManagement.handleMoveChat,
    handleSelectChat: chatManagement.handleSelectChat,
  };
};

export default useBrainstormingChatPage;
