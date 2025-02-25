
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
