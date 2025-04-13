export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      brainstorming_chat_messages: {
        Row: {
          chat_id: string
          content: string
          created_at: string
          id: string
          is_hidden: boolean | null
          role: string
        }
        Insert: {
          chat_id: string
          content: string
          created_at?: string
          id?: string
          is_hidden?: boolean | null
          role: string
        }
        Update: {
          chat_id?: string
          content?: string
          created_at?: string
          id?: string
          is_hidden?: boolean | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "brainstorming_chat_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "brainstorming_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      brainstorming_chats: {
        Row: {
          created_at: string
          id: string
          note_ids: string[] | null
          project_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          note_ids?: string[] | null
          project_id?: string | null
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note_ids?: string[] | null
          project_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brainstorming_chats_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "brainstorming_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      brainstorming_projects: {
        Row: {
          created_at: string
          id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_attached_meta_summaries: {
        Row: {
          chat_id: string
          created_at: string
          id: string
          meta_summary_id: string
          user_id: string
        }
        Insert: {
          chat_id: string
          created_at?: string
          id?: string
          meta_summary_id: string
          user_id: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          id?: string
          meta_summary_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_attached_meta_summaries_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "brainstorming_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_attached_meta_summaries_meta_summary_id_fkey"
            columns: ["meta_summary_id"]
            isOneToOne: false
            referencedRelation: "meta_summaries"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_attached_notes: {
        Row: {
          chat_id: string
          created_at: string
          id: string
          note_id: string
          user_id: string
        }
        Insert: {
          chat_id: string
          created_at?: string
          id?: string
          note_id: string
          user_id: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          id?: string
          note_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_attached_notes_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "brainstorming_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_attached_notes_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_attached_notes_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "public_shared_notes_view"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_summaries: {
        Row: {
          content: string
          created_at: string
          id: string
          summaries_included: string[]
          title: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          summaries_included?: string[]
          title: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          summaries_included?: string[]
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      note_groups: {
        Row: {
          color: string
          created_at: string | null
          id: string
          name: string
          user_id: string | null
        }
        Insert: {
          color?: string
          created_at?: string | null
          id?: string
          name: string
          user_id?: string | null
        }
        Update: {
          color?: string
          created_at?: string | null
          id?: string
          name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "note_groups_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          content: string | null
          created_at: string | null
          file_path: string | null
          file_type: string | null
          id: string
          is_rtl: boolean | null
          language: string | null
          pinned: boolean | null
          summary: string | null
          summary_length: string | null
          title: string
          type: Database["public"]["Enums"]["note_type"]
          updated_at: string | null
          user_id: string | null
          word_count: number | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          is_rtl?: boolean | null
          language?: string | null
          pinned?: boolean | null
          summary?: string | null
          summary_length?: string | null
          title: string
          type: Database["public"]["Enums"]["note_type"]
          updated_at?: string | null
          user_id?: string | null
          word_count?: number | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          is_rtl?: boolean | null
          language?: string | null
          pinned?: boolean | null
          summary?: string | null
          summary_length?: string | null
          title?: string
          type?: Database["public"]["Enums"]["note_type"]
          updated_at?: string | null
          user_id?: string | null
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notes_to_groups: {
        Row: {
          group_id: string
          note_id: string
        }
        Insert: {
          group_id: string
          note_id: string
        }
        Update: {
          group_id?: string
          note_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_to_groups_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "note_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_to_groups_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_to_groups_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "public_shared_notes_view"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ai_preferences: string[] | null
          field: string | null
          first_name: string | null
          id: string
          last_name: string | null
          onboarding_completed: boolean | null
          topics: string | null
          updated_at: string | null
          user_context: string | null
          user_type: string | null
        }
        Insert: {
          ai_preferences?: string[] | null
          field?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          onboarding_completed?: boolean | null
          topics?: string | null
          updated_at?: string | null
          user_context?: string | null
          user_type?: string | null
        }
        Update: {
          ai_preferences?: string[] | null
          field?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          onboarding_completed?: boolean | null
          topics?: string | null
          updated_at?: string | null
          user_context?: string | null
          user_type?: string | null
        }
        Relationships: []
      }
      shared_notes: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          note_id: string | null
          share_token: string
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          note_id?: string | null
          share_token: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          note_id?: string | null
          share_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_notes_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_notes_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "public_shared_notes_view"
            referencedColumns: ["id"]
          },
        ]
      }
      system_prompts: {
        Row: {
          content: string
          created_at: string
          description: string | null
          id: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          description?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          description?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      temp_recordings: {
        Row: {
          chunk_data: string
          created_at: string | null
          id: string
          timestamp: string | null
          user_id: string | null
        }
        Insert: {
          chunk_data: string
          created_at?: string | null
          id?: string
          timestamp?: string | null
          user_id?: string | null
        }
        Update: {
          chunk_data?: string
          created_at?: string | null
          id?: string
          timestamp?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      usage_stats: {
        Row: {
          last_reset: string | null
          recordings_limit: number | null
          recordings_used: number | null
          user_id: string
          words_limit: number | null
          words_used: number | null
        }
        Insert: {
          last_reset?: string | null
          recordings_limit?: number | null
          recordings_used?: number | null
          user_id: string
          words_limit?: number | null
          words_used?: number | null
        }
        Update: {
          last_reset?: string | null
          recordings_limit?: number | null
          recordings_used?: number | null
          user_id?: string
          words_limit?: number | null
          words_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "usage_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_shared_notes_view: {
        Row: {
          content: string | null
          created_at: string | null
          expires_at: string | null
          file_path: string | null
          file_type: string | null
          id: string | null
          is_rtl: boolean | null
          language: string | null
          pinned: boolean | null
          share_token: string | null
          summary: string | null
          summary_length: string | null
          title: string | null
          type: Database["public"]["Enums"]["note_type"] | null
          updated_at: string | null
          user_id: string | null
          word_count: number | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      cleanup_old_recordings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      is_note_shared: {
        Args: { note_id: string }
        Returns: boolean
      }
    }
    Enums: {
      note_type: "audio" | "pdf" | "doc" | "manual"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      note_type: ["audio", "pdf", "doc", "manual"],
    },
  },
} as const
