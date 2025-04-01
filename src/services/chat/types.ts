
import { Note } from '@/types/notes';

export interface BrainstormingChat {
  id: string;
  title: string;
  note_ids: string[];
  project_id: string | null;
  created_at: string;
}

export interface CreateChatParams {
  title?: string;
  projectId?: string;
}
