
export interface MetaSummary {
  id: string;
  user_id: string;
  title: string;
  summaries_included: string[];
  content: string;
  created_at: string;
}

export interface CreateMetaSummaryParams {
  noteIds: string[];
  title?: string;
}

// Add a join table interface for chat to meta-summary relationship
export interface ChatAttachedMetaSummary {
  id?: string;
  chat_id: string;
  meta_summary_id: string;
  user_id: string;
  created_at?: string;
}
