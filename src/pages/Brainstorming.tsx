
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { BrainstormingList } from "@/components/brainstorming/BrainstormingList";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { MessageSquare, Plus } from "lucide-react";
import { BrainstormingChat } from '@/services/brainstormingService';
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { useNavigate } from "react-router-dom";

const Brainstorming = () => {
  const { user } = useSupabaseAuth();
  const navigate = useNavigate();
  const { chats, isLoading, createChat, deleteChat } = useBrainstormingChats();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateChat = async () => {
    setIsCreating(true);
    try {
      const newChat = await createChat("New Brainstorm");
      setIsCreating(false);
      // Navigate to the chat detail page when implemented
      console.log('Created chat:', newChat);
    } catch (error) {
      setIsCreating(false);
      console.error('Error creating chat:', error);
    }
  };

  const handleSelectChat = (chat: BrainstormingChat) => {
    // Navigate to chat details when implemented
    console.log('Selected chat:', chat);
  };

  // Redirect to auth if not authenticated
  if (!user) {
    navigate("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="flex-1 flex flex-col">
        <div className="p-6 sm:p-10 flex-grow">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Brainstorming</h1>
              <p className="text-muted-foreground mt-1">
                Organize your thoughts and ideas through AI-assisted brainstorming
              </p>
            </div>
            <Button 
              onClick={handleCreateChat} 
              disabled={isCreating} 
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              New Chat
            </Button>
          </div>

          <BrainstormingList
            chats={chats}
            isLoading={isLoading}
            onDelete={deleteChat}
            onSelect={handleSelectChat}
          />
        </div>
      </div>
    </div>
  );
};

export default Brainstorming;
