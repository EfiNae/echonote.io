
import { fetchChatNotes } from '@/services/brainstormingService';
import { Note } from '@/types/notes';

export const useChatNotesQuery = () => {
  const fetchNotesForChat = async (chatId: string): Promise<Note[]> => {
    try {
      return await fetchChatNotes(chatId);
    } catch (error) {
      console.error('Error fetching notes for chat:', error);
      // Return empty array instead of throwing to prevent UI from breaking
      return [];
    }
  };

  return {
    fetchNotesForChat
  };
};
