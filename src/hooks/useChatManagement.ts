
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { BrainstormingChat } from '@/services/brainstormingService';

export const useChatManagement = (chatId?: string) => {
  const navigate = useNavigate();
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const { 
    chats, 
    isLoading: isChatsLoading, 
    createChat, 
    deleteChat, 
    updateChat,
    moveToProject
  } = useBrainstormingChats();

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

  const handleSelectChat = (chat: BrainstormingChat) => {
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
    chats,
    isChatsLoading,
    chatToRename,
    setChatToRename,
    chatToDelete,
    setChatToDelete,
    newTitle,
    setNewTitle,
    handleRenameChat,
    confirmRenameChat,
    handleDeleteChat,
    confirmDeleteChat,
    handleMoveChat,
    handleSelectChat,
    handleCreateChat
  };
};
