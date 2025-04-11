
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainstormingChat } from "@/components/brainstorming/BrainstormingChat";
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/shared/LoadingSpinner';

interface ChatContainerProps {
  chatId: string;
}

const ChatContainer: React.FC<ChatContainerProps> = ({ chatId }) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [currentChat, setCurrentChat] = useState<any>(null);
  const [chatSwitching, setChatSwitching] = useState(false);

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

  if (isLoading && !chatSwitching) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner message="Loading chat..." />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full animate-fade-in dark:bg-gray-900" style={{ height: '100vh' }}>
      {chatSwitching ? (
        <div className="flex items-center justify-center h-full">
          <div className="animate-pulse flex space-x-2">
            <div className="h-3 w-3 bg-primary rounded-full"></div>
            <div className="h-3 w-3 bg-primary rounded-full"></div>
            <div className="h-3 w-3 bg-primary rounded-full"></div>
          </div>
        </div>
      ) : (
        currentChat && (
          <BrainstormingChat 
            chatId={currentChat.id} 
            title={currentChat.title} 
            noteIds={currentChat.note_ids || []}
          />
        )
      )}
    </div>
  );
};

export default ChatContainer;
