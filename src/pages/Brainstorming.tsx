
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import BrainStormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import { BrainstormingChat } from '@/components/brainstorming/BrainstormingChat';
import { useProjects } from '@/hooks/useProjects';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { SidebarProvider } from '@/components/ui/sidebar';

const Brainstorming = () => {
  const navigate = useNavigate();
  const { session, profile, loading: authLoading } = useSupabaseAuth();
  const { projects, isLoading: projectsLoading, createProject, updateProject, deleteProject } = useProjects();
  const { 
    chats, 
    isLoading: chatsLoading, 
    createChat,
    updateChat,
    moveToProject,
    deleteChat
  } = useBrainstormingChats();
  
  // Local state for UI
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (session && profile && !profile.onboarding_completed) {
      console.log("Brainstorming: Redirecting to onboarding");
      navigate('/onboarding');
    }
  }, [session, profile, navigate]);

  useEffect(() => {
    // Initialize expanded projects when projects are loaded
    if (projects && projects.length > 0) {
      setExpandedProjects(new Set(projects.map(p => p.id)));
    }
  }, [projects]);

  // Handle project expansion toggle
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

  // Handle chat selection
  const handleSelectChat = (chatId: string) => {
    setSelectedChat(chatId);
  };

  // Handle chat creation
  const handleCreateChat = async () => {
    try {
      const newChat = await createChat({ title: "New Brainstorm" });
      if (newChat) {
        setSelectedChat(newChat.id);
      }
    } catch (error) {
      console.error("Failed to create chat:", error);
    }
  };

  // Handle project creation
  const handleCreateProject = async () => {
    try {
      await createProject("New Project");
    } catch (error) {
      console.error("Failed to create project:", error);
    }
  };

  // Find selected chat object
  const selectedChatObject = chats.find(chat => chat.id === selectedChat);

  if (authLoading || projectsLoading || chatsLoading) {
    return <LoadingSpinner message="Loading brainstorming..." />;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar wrapped with SidebarProvider */}
      <SidebarProvider>
        <BrainStormingSidebar
          projects={projects}
          chats={chats}
          isLoading={projectsLoading || chatsLoading}
          selectedChat={selectedChat}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          expandedProjects={expandedProjects}
          toggleProjectExpanded={toggleProjectExpanded}
          handleCreateChat={handleCreateChat}
          handleCreateProject={handleCreateProject}
          handleSelectChat={(chat) => setSelectedChat(chat.id)}
          handleRenameProject={(id, title) => updateProject({ id, updates: { title } })}
          handleDeleteProject={(id) => deleteProject(id)}
          handleRenameChat={(id, title) => updateChat({ id, updates: { title } })}
          handleDeleteChat={(id) => deleteChat(id)}
          handleMoveChat={(chatId, projectId) => moveToProject({ chatId, projectId })}
          isCreating={false}
        />
      </SidebarProvider>
      
      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedChat && selectedChatObject ? (
          <BrainstormingChat
            chatId={selectedChatObject.id}
            title={selectedChatObject.title}
            noteIds={selectedChatObject.note_ids || []}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-white">
            <div className="text-center">
              <h3 className="text-lg font-medium text-gray-700">No chat selected</h3>
              <p className="mt-1 text-sm text-gray-500">Select a chat from the sidebar or create a new one</p>
              <button
                onClick={handleCreateChat}
                className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
              >
                Create new brainstorm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Brainstorming;
