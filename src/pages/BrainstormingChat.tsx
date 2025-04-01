
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BrainstormingChat as BrainChat } from "@/components/brainstorming/BrainstormingChat";
import { supabase } from '@/integrations/supabase/client';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import MainSidebar from '@/components/dashboard/MainSidebar';
import BrainstormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { useProjects } from '@/hooks/useProjects';
import { toast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import BrainstormingDialogs from '@/components/brainstorming/BrainstormingDialogs';

const BrainstormingChat = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentChat, setCurrentChat] = useState<any>(null);
  const [chatSwitching, setChatSwitching] = useState(false);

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

  // Fetch the current chat when chatId changes
  useEffect(() => {
    const fetchChat = async () => {
      if (!chatId) return;
      
      // If this is a navigation between chats, show a short loading state
      if (currentChat && currentChat.id !== chatId) {
        setChatSwitching(true);
      } else {
        setIsLoading(true);
      }
      
      try {
        const { data, error } = await supabase
          .from('brainstorming_chats')
          .select('*')
          .eq('id', chatId)
          .single();
        
        if (error) {
          throw error;
        }
        
        if (!data) {
          toast({
            title: "Chat not found",
            description: "The requested chat could not be found.",
            variant: "destructive"
          });
          navigate('/brainstorming');
          return;
        }
        
        setCurrentChat(data);
        
        // Expand the project that contains this chat
        if (data.project_id) {
          setExpandedProjects(prev => {
            const newSet = new Set(prev);
            newSet.add(data.project_id);
            return newSet;
          });
        }
      } catch (error) {
        console.error('Error fetching chat:', error);
        toast({
          title: "Error",
          description: "Failed to load the chat. Please try again.",
          variant: "destructive"
        });
        navigate('/brainstorming');
      } finally {
        // Use a shorter timeout for chat switching to make it feel snappier
        if (chatSwitching) {
          setTimeout(() => {
            setChatSwitching(false);
            setIsLoading(false);
          }, 300);
        } else {
          setIsLoading(false);
        }
      }
    };
    
    fetchChat();
  }, [chatId, navigate]);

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
      
      // Update local state immediately if this is the current chat
      if (chatToRename.id === chatId && currentChat) {
        setCurrentChat({
          ...currentChat,
          title: newTitle.trim()
        });
      }
      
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
    
    // Update local state immediately if this is the current chat
    if (chatId === currentChat?.id) {
      setCurrentChat(prev => ({
        ...prev,
        project_id: projectId
      }));
    }
  };

  const handleSelectChat = (chat: any) => {
    if (chat.id === chatId) return; // Don't reload if it's the same chat
    setChatSwitching(true);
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

  // Show loading state during initial load
  if ((isLoading || isChatsLoading || isProjectsLoading) && !chatSwitching) {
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
      <div className="flex-1 flex flex-col animate-fade-in dark:bg-gray-900">
        {chatSwitching && (
          <div className="flex items-center justify-center h-full">
            <div className="animate-pulse flex space-x-2">
              <div className="h-3 w-3 bg-primary rounded-full"></div>
              <div className="h-3 w-3 bg-primary rounded-full"></div>
              <div className="h-3 w-3 bg-primary rounded-full"></div>
            </div>
          </div>
        )}
        
        {!chatSwitching && currentChat && (
          <BrainChat 
            chatId={currentChat.id} 
            title={currentChat.title} 
            noteIds={currentChat.note_ids || []}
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

export default BrainstormingChat;
