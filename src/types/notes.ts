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
  group_id?: string; // Added this property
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

  // New B2B professional fields
  job_role?: string | null;
  seniority_level?: string | null;
  industry?: string | null;
  company_size?: string | null;
  tech_stack?: string[] | null;
  work_focus?: string | null;
  team_size?: string | null;
  collaboration_type?: string[] | null;

  // Legacy fields (kept for backward compatibility)
  user_type?: UserType;
  field?: string;
  topics?: string; // This is stored as a string in the database
  ai_preferences?: string[];

  // Additional context
  user_context?: string;
  onboarding_completed?: boolean;

  // AI model preference (for code_tester persona)
  ai_model_preference?: 'gpt' | 'claude';
}
