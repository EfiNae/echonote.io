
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
  summary_length?: 'concise' | 'balanced' | 'detailed';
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
  topics?: string;
  ai_preferences?: string[];
  onboarding_completed?: boolean;
}

