
import { useCallback } from 'react';
import { fetchChatNotes } from '@/services/brainstormingService';
import { Note } from '@/types/notes';

export const useChatNotesQuery = () => {
  // Memoize the fetch function to prevent unnecessary re-renders
  const fetchNotesForChat = useCallback(async (chatId: string): Promise<Note[]> => {
    try {
      return await fetchChatNotes(chatId);
    } catch (error) {
      console.error('Error fetching notes for chat:', error);
      // Return empty array instead of throwing to prevent UI from breaking
      return [];
    }
  }, []); // No dependencies - the service function is stable

  return {
    fetchNotesForChat
  };
};
