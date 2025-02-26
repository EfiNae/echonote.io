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

export type SummaryLengthOption = {
  value: 'concise' | 'balanced' | 'detailed';
  label: string;
  description: string;
  openaiInstruction: string;
};

export const SUMMARY_LENGTH_OPTIONS: SummaryLengthOption[] = [
  {
    value: 'concise',
    label: 'Concise',
    description: 'Key points and main takeaways',
    openaiInstruction: 'Create a focused summary that captures the essential points and main ideas, while maintaining necessary context and clarity. Aim for brevity without sacrificing important details.'
  },
  {
    value: 'balanced',
    label: 'Balanced',
    description: 'Moderate detail with context',
    openaiInstruction: 'Provide a well-rounded summary that balances key points with supporting details. Include context where needed and maintain a clear narrative structure.'
  },
  {
    value: 'detailed',
    label: 'Detailed',
    description: 'Comprehensive with examples',
    openaiInstruction: 'Create a comprehensive summary that includes main points, supporting details, and relevant examples. Ensure all significant information is captured while maintaining clarity and structure.'
  }
];
