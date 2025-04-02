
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
