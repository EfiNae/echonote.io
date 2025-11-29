
import { useCallback } from 'react';
import { useChatsQuery } from './brainstorming/useChatsQuery';
import { useChatMutations } from './brainstorming/useChatMutations';
import { useNoteAttachmentMutations } from './brainstorming/useNoteAttachmentMutations';
import { useChatNotesQuery } from './brainstorming/useChatNotesQuery';
import { BrainstormingChat } from '@/services/brainstormingService';

export const useBrainstormingChats = () => {
  const { chats, isLoading, error } = useChatsQuery();

  const {
    createChat,
    isCreating,
    updateChat,
    isUpdating,
    moveToProject,
    isMoving,
    deleteChat,
    isDeleting,
    updateChatPersona,
    isUpdatingPersona
  } = useChatMutations();

  const {
    attachNotes,
    isAttaching,
    detachNote,
    isDetaching,
    // We can safely use these aliases since we added them in useNoteAttachmentMutations
    addNotesToChat,
    isAddingNotes,
    removeNoteFromChat,
    isRemovingNote
  } = useNoteAttachmentMutations();

  const { fetchNotesForChat } = useChatNotesQuery();

  // Memoize the getBrainstormingChat function to prevent unnecessary re-renders
  const getBrainstormingChat = useCallback((chatId: string): BrainstormingChat | undefined => {
    return chats.find(chat => chat.id === chatId);
  }, [chats]);

  return {
    // Queries
    chats,
    isLoading,
    error,

    // Chat mutations
    createChat,
    isCreating,
    updateChat,
    isUpdating,
    moveToProject,
    isMoving,
    deleteChat,
    isDeleting,
    updateChatPersona,
    isUpdatingPersona,

    // Note attachments - provide both naming conventions for maximum compatibility
    attachNotes,
    addNotesToChat,
    isAttaching,
    isAddingNotes,
    detachNote,
    removeNoteFromChat,
    isDetaching,
    isRemovingNote,

    // Note fetching
    fetchNotesForChat,

    // Get a specific chat
    getBrainstormingChat
  };
};
