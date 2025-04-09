
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { BrainstormingChat } from '@/services/brainstormingService';
import { useAIResponseHandler } from './useAIResponseHandler';

export function useChatCreation(
  createChat: (params: { title?: string, projectId?: string }) => Promise<BrainstormingChat | null>
) {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const { saveInitialMessages } = useAIResponseHandler();

  const handleCreateChat = async (initialMessage?: string) => {
    if (isCreating) return null;
    
    setIsCreating(true);
    try {
      // Generate title from the initial message if provided
      let title = "Untitled Chat";
      if (initialMessage) {
        // Extract first 4 words for the title
        const words = initialMessage.trim().split(/\s+/);
        const titleWords = words.slice(0, 4).join(' ');
        title = titleWords + (words.length > 0 ? "..." : "");
        if (title.trim().length === 0) {
          title = "Untitled Chat";
        }
      }
        
      const newChat = await createChat({ title });
      
      if (newChat && newChat.id) {
        console.log(`Created new chat with ID: ${newChat.id}, navigating...`);
        
        // If there's an initial message, save it in the database immediately
        if (initialMessage && initialMessage.trim()) {
          try {
            await saveInitialMessages(newChat.id, initialMessage);
          } catch (error) {
            console.error('Error saving initial message:', error);
            // Continue navigation even if storing message fails
          }
        }
        
        // Navigate to the chat page
        navigate(`/brainstorming/${newChat.id}`);
        
        return newChat;
      }
      return null;
    } catch (error) {
      console.error('Error creating chat:', error);
      toast({
        title: 'Error',
        description: 'Failed to create new chat.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendNewMessage = async (message: string) => {
    if (!message.trim() || isCreating) return;
    
    try {
      setIsCreating(true);
      
      // Extract first 4 words for the title
      const words = message.trim().split(/\s+/);
      const titleWords = words.slice(0, 4).join(' ');
      const title = titleWords + (words.length > 0 ? "..." : "");
      
      // Create a new chat with the title
      const newChat = await createChat({ title });
      
      // Set this chat as selected and navigate
      if (newChat && newChat.id) {
        console.log(`Created new chat with ID: ${newChat.id} from message, navigating...`);

        try {
          await saveInitialMessages(newChat.id, message);
        } catch (error) {
          console.error('Error handling initial message:', error);
          // Continue navigation even if storing message fails
        }
        
        // Force navigation to the new chat page
        navigate(`/brainstorming/${newChat.id}`);
      }
    } catch (error) {
      console.error('Error creating chat:', error);
      toast({
        title: 'Error',
        description: 'Failed to create new chat.',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return {
    isCreating,
    handleCreateChat,
    handleSendNewMessage
  };
}
