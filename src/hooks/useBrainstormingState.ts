
import { useState, useEffect, useRef } from 'react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export function useBrainstormingState(
  chats: BrainstormingChat[],
  projects: BrainstormingProject[],
  createChat: (params: { title?: string, projectId?: string }) => Promise<BrainstormingChat | null>,
) {
  const navigate = useNavigate();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set(projects.map(p => p.id)));
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  const chatContentRef = useRef<HTMLDivElement>(null);
  const [newChatInput, setNewChatInput] = useState('');
  const [initialChatMessage, setInitialChatMessage] = useState<string | undefined>(undefined);
  const [isCreating, setIsCreating] = useState(false);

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

  // Helper function to call the OpenAI API and get a response for the first message
  const getInitialAIResponse = async (message: string): Promise<string> => {
    try {
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { messages: [{ role: 'user', content: message }] }
      });
      
      if (error) {
        console.error('Error calling AI assistant for initial response:', error);
        return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
      }
      
      return data.response;
    } catch (error) {
      console.error('Error getting initial AI response:', error);
      return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
    }
  };

  const handleCreateChat = async (initialMessage?: string) => {
    setIsCreating(true);
    try {
      // Generate title from the initial message if provided
      let title = "Untitled Chat";
      if (initialMessage) {
        // Extract first 4 words for the title
        const words = initialMessage.trim().split(/\s+/);
        const titleWords = words.slice(0, 4).join(' ');
        title = titleWords + (words.length > 4 ? "..." : "");
        if (title.trim().length === 0) {
          title = "Untitled Chat";
        }
      }
        
      const newChat = await createChat({ title });
      
      if (newChat && newChat.id) {
        console.log(`Created new chat with ID: ${newChat.id}, navigating...`);
        
        // If there's an initial message, save it in the database immediately
        if (initialMessage && initialMessage.trim()) {
          // Store the initial message in brainstorming_chat_messages
          await supabase
            .from('brainstorming_chat_messages')
            .insert({
              chat_id: newChat.id,
              role: 'user',
              content: initialMessage.trim()
            });
          
          // Get AI response for the initial message
          const aiResponse = await getInitialAIResponse(initialMessage);
          
          // Store the AI response in the database
          await supabase
            .from('brainstorming_chat_messages')
            .insert({
              chat_id: newChat.id,
              role: 'assistant',
              content: aiResponse
            });
          
          // We also set it in state to ensure it appears in the UI immediately
          setInitialChatMessage(initialMessage);
        }
        
        // Navigate to the chat page
        navigate(`/brainstorming/${newChat.id}`);
        
        // We still set these values for state consistency
        setSelectedChat(newChat.id);
        setNewChatInput('');
        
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
      const title = titleWords + (words.length > 4 ? "..." : "");
      
      // Create a new chat with the title
      const newChat = await createChat({ title });
      
      // Set this chat as selected and navigate
      if (newChat && newChat.id) {
        console.log(`Created new chat with ID: ${newChat.id} from message, navigating...`);

        // Store the initial message in brainstorming_chat_messages
        await supabase
          .from('brainstorming_chat_messages')
          .insert({
            chat_id: newChat.id,
            role: 'user',
            content: message.trim()
          });
        
        // Get AI response for the initial message
        const aiResponse = await getInitialAIResponse(message);
        
        // Store the AI response in the database
        await supabase
          .from('brainstorming_chat_messages')
          .insert({
            chat_id: newChat.id,
            role: 'assistant',
            content: aiResponse
          });
        
        // Store the initial message to be displayed in the chat
        setInitialChatMessage(message);
        setNewChatInput('');
        
        // Force navigation to the new chat page
        navigate(`/brainstorming/${newChat.id}`);
        
        // We still set the selected chat for state consistency
        setSelectedChat(newChat.id);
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

  const handleSelectChat = (chat: BrainstormingChat) => {
    console.log(`Selecting chat: ${chat.id}`);
    // Navigate to the chat page instead of just setting state
    navigate(`/brainstorming/${chat.id}`);
    setSelectedChat(chat.id);
    // Clear any initial message when explicitly selecting a chat
    setInitialChatMessage(undefined);
  };

  return {
    selectedChat,
    setSelectedChat,
    searchQuery,
    setSearchQuery,
    expandedProjects,
    setExpandedProjects,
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
    chatContentRef,
    newChatInput,
    setNewChatInput,
    initialChatMessage,
    setInitialChatMessage,
    isCreating,
    setIsCreating,
    handleCreateChat,
    handleSendNewMessage,
    toggleProjectExpanded,
    handleSelectChat
  };
}
