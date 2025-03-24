
import { Note } from '@/types/notes';

export interface SharedNoteState {
  note: Note | null;
  loading: boolean;
  error: string | null;
  noteIsRTL: boolean;
  debugInfo?: {
    tokenReceived: string | null;
    noteFound: boolean;
    expiration: string | null;
    supabaseError?: string;
    noteId?: string;
  };
}

export interface SharedNoteDebugInfo {
  tokenReceived: string | null;
  noteFound: boolean;
  expiration: string | null;
  supabaseError?: string;
  noteId?: string;
}
