
import { adminClient } from '../utils/supabaseClient.ts'

// Function to format the notes for better context
export const formatNotesContext = async (noteIds: string[], isFirstMessage: boolean = false): Promise<string> => {
  if (!noteIds || noteIds.length === 0) {
    return '';
  }

  try {
    console.log(`Formatting notes context for ${noteIds.length} notes. isFirstMessage: ${isFirstMessage}`);
    
    // Use the admin client to bypass RLS policies
    const { data: notes, error } = await adminClient
      .from('notes')
      .select('id, title, content, summary')
      .in('id', noteIds);

    if (error) {
      console.error('Error fetching notes for context:', error);
      return '';
    }

    if (!notes || notes.length === 0) {
      return '';
    }

    // For the first message, include comprehensive note content
    if (isFirstMessage) {
      // Format notes for better context with full content
      let formattedNotes = '  IMPORTANT - USER HAS ATTACHED NOTES WITH THIS CONTENT:\n';
      formattedNotes += '  =========================================\n\n';

      notes.forEach((note, index) => {
        formattedNotes += `  NOTE ${index + 1} - ID: "${note.id}" - Title: "${note.title}"\n\n`;
        formattedNotes += `  Content:\n${note.summary || note.content || "No content"}\n\n`;
      });

      formattedNotes += '  =========================================\n';
      
      console.log(`FIRST MESSAGE: Full note context included for ${notes.length} notes`);
      return formattedNotes;
    } 
    // For subsequent messages, only include note IDs and titles for reference
    else {
      let formattedNotes = '  REFERENCE - User has these notes attached (IDs and titles only):\n';
      
      notes.forEach((note, index) => {
        formattedNotes += `  NOTE ${index + 1} - ID: "${note.id}" - Title: "${note.title}"\n`;
      });
      
      console.log(`SUBSEQUENT MESSAGE: Minimal note context included for ${notes.length} notes`);
      return formattedNotes;
    }
  } catch (error) {
    console.error('Error formatting notes context:', error);
    return '';
  }
};

// Function to safely get attached notes from either the new table or legacy field
export const getAttachedNoteIds = async (chatId: string): Promise<string[]> => {
  try {
    // First try the chat_attached_notes table using the admin client to bypass RLS
    const { data: attachedNotes, error: attachedNotesError } = await adminClient
      .from('chat_attached_notes')
      .select('note_id')
      .eq('chat_id', chatId);
    
    if (!attachedNotesError && attachedNotes && attachedNotes.length > 0) {
      console.log(`Found ${attachedNotes.length} notes in chat_attached_notes table`);
      return attachedNotes.map(item => item.note_id);
    }
    
    // Fallback to legacy note_ids field
    console.log('Falling back to legacy note_ids field');
    const { data: chat, error: chatError } = await adminClient
      .from('brainstorming_chats')
      .select('note_ids')
      .eq('id', chatId)
      .single();
    
    if (!chatError && chat && chat.note_ids && chat.note_ids.length > 0) {
      console.log(`Found ${chat.note_ids.length} notes in legacy field`);
      return chat.note_ids;
    }
    
    return [];
  } catch (error) {
    console.error('Error getting attached note IDs:', error);
    return [];
  }
};
