
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjects } from '@/hooks/useProjects';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';

export const useBrainstormingChatPage = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  
  // State variables
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  
  // Fetch chat data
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

  // Set expanded projects when projects data loads
  useEffect(() => {
    if (projects.length > 0) {
      setExpandedProjects(new Set(projects.map(p => p.id)));
    }
  }, [projects]);

  const toggleProjectExpanded = (projectId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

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

  const handleDeleteProject = (id: string) => {
    setProjectToDelete(id);
  };

  const confirmDeleteProject = () => {
    if (projectToDelete) {
      deleteProject(projectToDelete);
      setProjectToDelete(null);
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

  const handleDeleteChat = (id: string) => {
    setChatToDelete(id);
  };

  const confirmDeleteChat = async () => {
    if (chatToDelete) {
      try {
        await deleteChat(chatToDelete);
        if (chatToDelete === chatId) {
          navigate('/brainstorming');
        }
        setChatToDelete(null);
      } catch (error) {
        console.error('Error deleting chat:', error);
      }
    }
  };

  const handleMoveChat = (chatId: string, projectId: string | null) => {
    moveToProject({ chatId, projectId });
  };

  const handleSelectChat = (chat: any) => {
    if (chat.id === chatId) return; // Don't reload if it's the same chat
    navigate(`/brainstorming/${chat.id}`);
  };

  const handleCreateChat = async () => {
    try {
      const newChat = await createChat({ title: "New Brainstorm" });
      if (newChat) {
        navigate(`/brainstorming/${newChat.id}`);
      }
    } catch (error) {
      console.error('Error creating chat:', error);
    }
  };

  return {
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
  };
};

export default useBrainstormingChatPage;
