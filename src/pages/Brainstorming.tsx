import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { BrainstormingList } from "@/components/brainstorming/BrainstormingList";
import { BrainstormingChat } from "@/components/brainstorming/BrainstormingChat";
import { ProjectList } from "@/components/brainstorming/ProjectList";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { useProjects } from "@/hooks/useProjects";
import { MessageSquare, Plus, Search, MoreVertical } from "lucide-react";
import { BrainstormingChat as BrainstormingChatType } from '@/services/brainstormingService';
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Sidebar from '@/components/dashboard/Sidebar';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import { Input } from "@/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  
  const [isCreating, setIsCreating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarView, setSidebarView] = useState<'projects' | 'chats'>('projects');
  const chatContentRef = useRef<HTMLDivElement>(null);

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

  // Scroll chat to bottom when selecting a new chat
  useEffect(() => {
    if (selectedChat && chatContentRef.current) {
      const scrollElement = chatContentRef.current.querySelector('.chat-messages');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [selectedChat]);

  // If the selected chat is deleted, clear the selection
  useEffect(() => {
    if (selectedChat && !chats.find(chat => chat.id === selectedChat)) {
      setSelectedChat(null);
    }
  }, [chats, selectedChat]);

  const handleCreateChat = async () => {
    setIsCreating(true);
    try {
      // Fix: Pass an object of type CreateChatParams instead of a string
      const newChat = await createChat({ title: "New Brainstorm" });
      if (newChat && newChat.id) {
        setSelectedChat(newChat.id);
      }
      setIsCreating(false);
    } catch (error) {
      setIsCreating(false);
      console.error('Error creating chat:', error);
    }
  };

  const handleCreateProject = async () => {
    try {
      // Fix: Pass the default title parameter to createProject
      await createProject("New Project");
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const handleRenameProject = (id: string, newTitle: string) => {
    updateProject({ id, updates: { title: newTitle } });
  };

  const handleMoveChat = (chatId: string, projectId: string | null) => {
    moveToProject({ chatId, projectId });
  };

  const handleSelectChat = (chat: BrainstormingChatType) => {
    setSelectedChat(chat.id);
  };

  const handleRenameChat = (id: string, newTitle: string) => {
    updateChat({ id, updates: { title: newTitle } });
  };

  const handleDeleteChat = async (id: string) => {
    try {
      if (selectedChat === id) {
        setSelectedChat(null);
      }
      await deleteChat(id);
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  };

  // Filter chats based on search query
  const filteredChats = chats.filter(chat => 
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Find selected chat
  const currentChat = chats.find(chat => chat.id === selectedChat);

  // Show loading state while checking authentication
  if (authChecking) {
    return <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>;
  }

  const isLoading = isChatsLoading || isProjectsLoading;

  // Authenticated users will see the brainstorming interface
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Main EchoNote Sidebar */}
      <Sidebar 
        profile={profile} 
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      {/* Brainstorming sidebar panel */}
      <div className="w-60 border-r bg-white overflow-y-auto flex flex-col animate-fade-in">
        <div className="p-3 border-b">
          <Button 
            onClick={handleCreateChat} 
            disabled={isCreating}
            className="w-full flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
          
          {/* Search input */}
          <div className="mt-3 relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>

          {/* Toggle between Projects and All Chats view */}
          <Tabs defaultValue="projects" className="mt-3" onValueChange={(value) => setSidebarView(value as 'projects' | 'chats')}>
            <TabsList className="w-full">
              <TabsTrigger value="projects" className="flex-1">Projects</TabsTrigger>
              <TabsTrigger value="chats" className="flex-1">All Chats</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2">
          {sidebarView === 'projects' ? (
            <ProjectList 
              projects={projects}
              chats={filteredChats}
              isLoading={isLoading}
              onSelectChat={handleSelectChat}
              onCreateProject={handleCreateProject}
              onRenameProject={handleRenameProject}
              onDeleteProject={deleteProject}
              onMoveChat={handleMoveChat}
              selectedChatId={selectedChat}
            />
          ) : (
            <BrainstormingList 
              chats={filteredChats}
              isLoading={isLoading}
              onSelect={handleSelectChat}
              onDelete={handleDeleteChat}
              onRename={handleRenameChat}
              selectedChatId={selectedChat}
            />
          )}
        </div>
      </div>
      
      {/* Chat content area */}
      <div className="flex-1 flex flex-col animate-fade-in" ref={chatContentRef}>
        {selectedChat && currentChat ? (
          <BrainstormingChat chatId={currentChat.id} title={currentChat.title} />
        ) : (
          <div className="flex-1 flex items-center justify-center flex-col p-8 text-center">
            <MessageSquare className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-xl font-medium text-gray-800 mb-2">Welcome to Brainstorming</h3>
            <p className="text-gray-500 max-w-md mb-6">
              Start a new chat or select an existing one to begin brainstorming with AI assistance.
            </p>
            <Button onClick={handleCreateChat} disabled={isCreating}>
              <Plus className="mr-2 h-4 w-4" />
              Start New Chat
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Brainstorming;
