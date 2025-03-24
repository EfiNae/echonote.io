
export interface Note {
  id: string;
  title: string;
  created_at: string;
  summary: string;
  pinned: boolean;
  content: string;
  type: string;
  file_path?: string;
  file_type?: string;
  language?: string;
  is_rtl?: boolean;
  audio_url?: string;
}

export interface SharedNote {
  id: string;
  note_id: string;
  share_token: string;
  created_at: string;
  expires_at?: string;
}

export interface Group {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export type UserType = "student" | "professional";

export interface UserProfile {
  id: string;
  first_name?: string;
  last_name?: string;
  user_type?: UserType;
  field?: string;
  topics?: string; // This is stored as a string in the database
  ai_preferences?: string[];
  onboarding_completed?: boolean;
  user_context?: string; // Adding this property to fix the TypeScript error
}
