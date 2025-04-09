
import { useEffect } from 'react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import { useInitialChatState } from './brainstorming/useInitialChatState';
import { useProjectExpansion } from './brainstorming/useProjectExpansion';
import { useProjectManagement } from './brainstorming/useProjectManagement';
import { useChatManagement } from './brainstorming/useChatManagement';
import { useChatCreation } from './brainstorming/useChatCreation';
import { useChatSelection } from './brainstorming/useChatSelection';

export function useBrainstormingState(
  chats: BrainstormingChat[],
  projects: BrainstormingProject[],
  createChat: (params: { title?: string, projectId?: string }) => Promise<BrainstormingChat | null>,
) {
  // Use smaller, focused hooks
  const initialState = useInitialChatState();
  const projectExpansion = useProjectExpansion(projects);
  const projectManagement = useProjectManagement();
  const chatManagement = useChatManagement();
  const chatSelection = useChatSelection();
  const chatCreation = useChatCreation(createChat);

  // Scroll chat to bottom when selecting a new chat
  useEffect(() => {
    if (chatSelection.selectedChat && initialState.chatContentRef.current) {
      const scrollElement = initialState.chatContentRef.current.querySelector('.chat-messages');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [chatSelection.selectedChat, initialState.chatContentRef]);

  // If the selected chat is deleted, clear the selection
  useEffect(() => {
    if (chatSelection.selectedChat && !chats.find(chat => chat.id === chatSelection.selectedChat)) {
      chatSelection.setSelectedChat(null);
    }
  }, [chats, chatSelection.selectedChat, chatSelection.setSelectedChat]);

  return {
    // From initialState
    selectedChat: chatSelection.selectedChat,
    setSelectedChat: chatSelection.setSelectedChat,
    searchQuery: initialState.searchQuery,
    setSearchQuery: initialState.setSearchQuery,
    newChatInput: initialState.newChatInput,
    setNewChatInput: initialState.setNewChatInput,
    initialChatMessage: chatSelection.initialChatMessage,
    setInitialChatMessage: chatSelection.setInitialChatMessage,
    isCreating: chatCreation.isCreating,
    isLoading: chatSelection.isLoading,
    setIsLoading: chatSelection.setIsLoading,
    chatContentRef: initialState.chatContentRef,
    
    // From projectExpansion
    expandedProjects: projectExpansion.expandedProjects,
    setExpandedProjects: projectExpansion.setExpandedProjects,
    toggleProjectExpanded: projectExpansion.toggleProjectExpanded,
    
    // From projectManagement
    projectToRename: projectManagement.projectToRename,
    setProjectToRename: projectManagement.setProjectToRename,
    newTitle: projectManagement.newTitle,
    setNewTitle: projectManagement.setNewTitle,
    projectToDelete: projectManagement.projectToDelete,
    setProjectToDelete: projectManagement.setProjectToDelete,
    
    // From chatManagement
    chatToRename: chatManagement.chatToRename,
    setChatToRename: chatManagement.setChatToRename,
    chatToDelete: chatManagement.chatToDelete,
    setChatToDelete: chatManagement.setChatToDelete,
    
    // From chatCreation
    handleCreateChat: chatCreation.handleCreateChat,
    handleSendNewMessage: chatCreation.handleSendNewMessage,
    
    // From chatSelection
    handleSelectChat: chatSelection.handleSelectChat
  };
}
