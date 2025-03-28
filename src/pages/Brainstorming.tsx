
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { BrainstormingList } from "@/components/brainstorming/BrainstormingList";
import { BrainstormingChat } from "@/components/brainstorming/BrainstormingChat";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { MessageSquare, Plus } from "lucide-react";
import { BrainstormingChat as BrainstormingChatType } from '@/services/brainstormingService';
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Sidebar from '@/components/dashboard/Sidebar';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';

const Brainstorming = () => {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const { chats, isLoading, createChat, deleteChat } = useBrainstormingChats();
  const [isCreating, setIsCreating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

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

  const handleCreateChat = async () => {
    setIsCreating(true);
    try {
      const newChat = await createChat("New Brainstorm");
      setIsCreating(false);
      setSelectedChat(newChat.id);
    } catch (error) {
      setIsCreating(false);
      console.error('Error creating chat:', error);
    }
  };

  const handleSelectChat = (chat: BrainstormingChatType) => {
    setSelectedChat(chat.id);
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

  // Authenticated users will see the brainstorming interface
  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar 
        profile={profile} 
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      {/* Chat list panel */}
      <div className="w-64 border-r bg-white overflow-y-auto flex flex-col">
        <div className="p-4 border-b">
          <Button 
            onClick={handleCreateChat} 
            disabled={isCreating}
            className="w-full flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
          
          {/* Search input */}
          <div className="mt-4">
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm border rounded-md"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : filteredChats.length > 0 ? (
            <div className="space-y-1 p-2">
              {filteredChats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => handleSelectChat(chat)}
                  className={`p-2 rounded-lg cursor-pointer flex items-center gap-2 ${
                    selectedChat === chat.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'
                  }`}
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <div className="truncate">{chat.title}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 px-4 text-gray-500">
              {searchQuery ? 'No matching chats found' : 'No chats yet. Create your first chat!'}
            </div>
          )}
        </div>
      </div>
      
      {/* Chat content area */}
      <div className="flex-1 flex flex-col">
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
