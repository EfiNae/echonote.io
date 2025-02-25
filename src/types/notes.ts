
export type NoteType = 'audio' | 'pdf' | 'doc' | 'manual';

export interface Note {
  id: string;
  title: string;
  summary: string | null;
  content: string | null;
  type: NoteType;
  pinned: boolean;
  created_at: string;
  updated_at: string;
  file_path: string | null;
  file_type: string | null;
  word_count: number;
}

export interface NoteGroup {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface UsageStats {
  words_used: number;
  words_limit: number;
  recordings_used: number;
  recordings_limit: number;
  last_reset: string;
}
