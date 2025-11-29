-- =================================================================
-- EchoNote Complete Schema Migration
-- Generated from backup: db_cluster-11-06-2025@08-29-12.backup
-- Date: 2025-01-24
-- =================================================================

-- =================================================================
-- 1. CUSTOM TYPES
-- =================================================================

CREATE TYPE IF NOT EXISTS public.note_type AS ENUM (
    'audio',
    'pdf',
    'doc',
    'manual'
);

-- =================================================================
-- 2. DATABASE FUNCTIONS
-- =================================================================

-- Function: cleanup_old_recordings
CREATE OR REPLACE FUNCTION public.cleanup_old_recordings() RETURNS void
    LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM public.temp_recordings
  WHERE timestamp < NOW() - INTERVAL '24 hours';
END;
$$;

-- Function: handle_new_user (trigger for auth.users)
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
AS $$
begin
  insert into public.profiles (id, first_name, last_name, updated_at)
  values (
    new.id,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name',
    now()
  );
  return new;
end;
$$;

-- Function: handle_new_user_stats (trigger for profiles)
CREATE OR REPLACE FUNCTION public.handle_new_user_stats() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.usage_stats (user_id)
    VALUES (NEW.id);
    RETURN NEW;
END;
$$;

-- Function: is_note_shared (RLS helper)
CREATE OR REPLACE FUNCTION public.is_note_shared(note_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.shared_notes
    WHERE shared_notes.note_id = note_id
  );
END;
$$;

-- Function: update_updated_at_column (generic timestamp updater)
CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- =================================================================
-- 3. CORE TABLES
-- =================================================================

-- Table: profiles
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid NOT NULL PRIMARY KEY,
    first_name text,
    last_name text,
    updated_at timestamp with time zone,
    user_type text CHECK (user_type = ANY (ARRAY['student'::text, 'professional'::text])),
    field text,
    topics text,
    ai_preferences text[] DEFAULT '{}'::text[],
    onboarding_completed boolean DEFAULT false,
    user_context text,
    CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Table: notes
CREATE TABLE IF NOT EXISTS public.notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid,
    title text NOT NULL,
    summary text,
    content text,
    type public.note_type NOT NULL,
    pinned boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    file_path text,
    file_type text,
    word_count integer DEFAULT 0,
    summary_length text,
    language text,
    is_rtl boolean DEFAULT false,
    CONSTRAINT notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- Table: note_groups
CREATE TABLE IF NOT EXISTS public.note_groups (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid,
    name text NOT NULL,
    color text DEFAULT 'bg-gray-100'::text NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT note_groups_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- Table: notes_to_groups (M2M junction)
CREATE TABLE IF NOT EXISTS public.notes_to_groups (
    note_id uuid NOT NULL,
    group_id uuid NOT NULL,
    PRIMARY KEY (note_id, group_id),
    CONSTRAINT notes_to_groups_note_id_fkey FOREIGN KEY (note_id) REFERENCES public.notes(id) ON DELETE CASCADE,
    CONSTRAINT notes_to_groups_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.note_groups(id) ON DELETE CASCADE
);

-- Table: brainstorming_projects
CREATE TABLE IF NOT EXISTS public.brainstorming_projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid NOT NULL,
    title text DEFAULT 'New Project'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT brainstorming_projects_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Table: brainstorming_chats
CREATE TABLE IF NOT EXISTS public.brainstorming_chats (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid NOT NULL,
    title text DEFAULT 'New Brainstorm'::text NOT NULL,
    note_ids uuid[] DEFAULT '{}'::uuid[],
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    project_id uuid,
    CONSTRAINT brainstorming_chats_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
    CONSTRAINT brainstorming_chats_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.brainstorming_projects(id) ON DELETE SET NULL
);

-- Table: brainstorming_chat_messages
CREATE TABLE IF NOT EXISTS public.brainstorming_chat_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    chat_id uuid NOT NULL,
    role text NOT NULL CHECK (role = ANY (ARRAY['user'::text, 'assistant'::text, 'system'::text])),
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    is_hidden boolean DEFAULT false,
    CONSTRAINT brainstorming_chat_messages_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.brainstorming_chats(id) ON DELETE CASCADE
);

-- Table: chat_attached_notes (M2M: notes in chats)
CREATE TABLE IF NOT EXISTS public.chat_attached_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    chat_id uuid NOT NULL,
    note_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chat_attached_notes_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.brainstorming_chats(id) ON DELETE CASCADE,
    CONSTRAINT chat_attached_notes_note_id_fkey FOREIGN KEY (note_id) REFERENCES public.notes(id) ON DELETE CASCADE,
    CONSTRAINT chat_attached_notes_chat_id_note_id_key UNIQUE (chat_id, note_id)
);

-- Table: meta_summaries
CREATE TABLE IF NOT EXISTS public.meta_summaries (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid NOT NULL,
    title text NOT NULL,
    summaries_included uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT meta_summaries_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Table: chat_attached_meta_summaries (M2M: meta-summaries in chats)
CREATE TABLE IF NOT EXISTS public.chat_attached_meta_summaries (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    chat_id uuid NOT NULL,
    meta_summary_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid NOT NULL,
    CONSTRAINT chat_attached_meta_summaries_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.brainstorming_chats(id) ON DELETE CASCADE,
    CONSTRAINT chat_attached_meta_summaries_meta_summary_id_fkey FOREIGN KEY (meta_summary_id) REFERENCES public.meta_summaries(id) ON DELETE CASCADE,
    CONSTRAINT chat_attached_meta_summaries_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Table: shared_notes (public note sharing)
CREATE TABLE IF NOT EXISTS public.shared_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    note_id uuid,
    share_token uuid NOT NULL UNIQUE,
    created_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone DEFAULT (now() + '30 days'::interval),
    CONSTRAINT shared_notes_note_id_fkey FOREIGN KEY (note_id) REFERENCES public.notes(id) ON DELETE CASCADE
);

-- Table: system_prompts (AI configuration)
CREATE TABLE IF NOT EXISTS public.system_prompts (
    id text NOT NULL PRIMARY KEY,
    content text NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Table: temp_recordings (temporary chunked storage)
CREATE TABLE IF NOT EXISTS public.temp_recordings (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid,
    chunk_data text NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT temp_recordings_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Table: usage_stats (quota tracking)
CREATE TABLE IF NOT EXISTS public.usage_stats (
    user_id uuid NOT NULL PRIMARY KEY,
    words_used integer DEFAULT 0,
    words_limit integer DEFAULT 20000,
    recordings_used integer DEFAULT 0,
    recordings_limit integer DEFAULT 10,
    last_reset timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT usage_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- =================================================================
-- 4. VIEWS
-- =================================================================

CREATE OR REPLACE VIEW public.public_shared_notes_view AS
 SELECT n.id,
    n.user_id,
    n.title,
    n.summary,
    n.content,
    n.type,
    n.pinned,
    n.created_at,
    n.updated_at,
    n.file_path,
    n.file_type,
    n.word_count,
    n.summary_length,
    n.language,
    n.is_rtl,
    s.share_token,
    s.expires_at
   FROM (public.notes n
     JOIN public.shared_notes s ON ((s.note_id = n.id)))
  WHERE ((s.expires_at IS NULL) OR (s.expires_at > now()));

-- =================================================================
-- 5. INDEXES
-- =================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_user_type ON public.profiles USING btree (user_type);
CREATE INDEX IF NOT EXISTS notes_user_id_idx ON public.notes USING btree (user_id);
CREATE INDEX IF NOT EXISTS note_groups_user_id_idx ON public.note_groups USING btree (user_id);
CREATE INDEX IF NOT EXISTS notes_to_groups_note_id_idx ON public.notes_to_groups USING btree (note_id);
CREATE INDEX IF NOT EXISTS notes_to_groups_group_id_idx ON public.notes_to_groups USING btree (group_id);
CREATE INDEX IF NOT EXISTS idx_brainstorming_chat_messages_chat_id ON public.brainstorming_chat_messages USING btree (chat_id);
CREATE INDEX IF NOT EXISTS idx_shared_notes_token ON public.shared_notes USING btree (share_token);
CREATE INDEX IF NOT EXISTS idx_temp_recordings_timestamp ON public.temp_recordings USING btree ("timestamp");

-- =================================================================
-- 6. TRIGGERS
-- =================================================================

-- Trigger: Auto-create profile on user registration
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: Auto-create usage stats on profile creation
DROP TRIGGER IF EXISTS on_user_created_stats ON public.profiles;
CREATE TRIGGER on_user_created_stats
    AFTER INSERT ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_stats();

-- Trigger: Auto-update system_prompts timestamp
DROP TRIGGER IF EXISTS update_system_prompts_updated_at ON public.system_prompts;
CREATE TRIGGER update_system_prompts_updated_at
    BEFORE UPDATE ON public.system_prompts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =================================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- =================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes_to_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brainstorming_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brainstorming_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brainstorming_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_attached_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_attached_meta_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temp_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_stats ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY IF NOT EXISTS "Users can read own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY IF NOT EXISTS "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

-- Notes policies
CREATE POLICY IF NOT EXISTS "Users can view their own notes"
    ON public.notes FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Allow anonymous users to read shared notes"
    ON public.notes FOR SELECT TO anon
    USING (public.is_note_shared(id));

CREATE POLICY IF NOT EXISTS "Users can insert their own notes"
    ON public.notes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own notes"
    ON public.notes FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own notes"
    ON public.notes FOR DELETE
    USING (auth.uid() = user_id);

-- Note groups policies
CREATE POLICY IF NOT EXISTS "Users can view their own groups"
    ON public.note_groups FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can insert their own groups"
    ON public.note_groups FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own groups"
    ON public.note_groups FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own groups"
    ON public.note_groups FOR DELETE
    USING (auth.uid() = user_id);

-- Shared notes policies
CREATE POLICY IF NOT EXISTS "Anyone can read shared_notes"
    ON public.shared_notes FOR SELECT TO anon
    USING (true);

CREATE POLICY IF NOT EXISTS "Note owners can create share links"
    ON public.shared_notes FOR INSERT
    WITH CHECK (EXISTS (
      SELECT 1 FROM public.notes WHERE id = note_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Note owners can manage their share links"
    ON public.shared_notes FOR SELECT
    USING (EXISTS (
      SELECT 1 FROM public.notes WHERE id = note_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Note owners can delete their share links"
    ON public.shared_notes FOR DELETE
    USING (EXISTS (
      SELECT 1 FROM public.notes WHERE id = note_id AND user_id = auth.uid()
    ));

-- System prompts policy
CREATE POLICY IF NOT EXISTS "Allow read for authenticated users"
    ON public.system_prompts FOR SELECT TO authenticated
    USING (true);

-- Brainstorming projects policies
CREATE POLICY IF NOT EXISTS "Users can view their own projects"
    ON public.brainstorming_projects FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can create their own projects"
    ON public.brainstorming_projects FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own projects"
    ON public.brainstorming_projects FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own projects"
    ON public.brainstorming_projects FOR DELETE
    USING (auth.uid() = user_id);

-- Brainstorming chats policies
CREATE POLICY IF NOT EXISTS "Users can view their own brainstorming chats"
    ON public.brainstorming_chats FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can create their own brainstorming chats"
    ON public.brainstorming_chats FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own brainstorming chats"
    ON public.brainstorming_chats FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own brainstorming chats"
    ON public.brainstorming_chats FOR DELETE
    USING (auth.uid() = user_id);

-- Brainstorming chat messages policies (inherit from chat)
CREATE POLICY IF NOT EXISTS "Users can view messages in their chats"
    ON public.brainstorming_chat_messages FOR SELECT
    USING (EXISTS (
      SELECT 1 FROM public.brainstorming_chats WHERE id = chat_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Users can create messages in their chats"
    ON public.brainstorming_chat_messages FOR INSERT
    WITH CHECK (EXISTS (
      SELECT 1 FROM public.brainstorming_chats WHERE id = chat_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Users can update messages in their chats"
    ON public.brainstorming_chat_messages FOR UPDATE
    USING (EXISTS (
      SELECT 1 FROM public.brainstorming_chats WHERE id = chat_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Users can delete messages in their chats"
    ON public.brainstorming_chat_messages FOR DELETE
    USING (EXISTS (
      SELECT 1 FROM public.brainstorming_chats WHERE id = chat_id AND user_id = auth.uid()
    ));

-- Chat attached notes policies
CREATE POLICY IF NOT EXISTS "Users can view notes attached to their chats"
    ON public.chat_attached_notes FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can attach notes to their chats"
    ON public.chat_attached_notes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can remove notes from their chats"
    ON public.chat_attached_notes FOR DELETE
    USING (auth.uid() = user_id);

-- Meta summaries policies
CREATE POLICY IF NOT EXISTS "Users can view their own meta summaries"
    ON public.meta_summaries FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can create their own meta summaries"
    ON public.meta_summaries FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own meta summaries"
    ON public.meta_summaries FOR DELETE
    USING (auth.uid() = user_id);

-- Chat attached meta summaries policies
CREATE POLICY IF NOT EXISTS "Users can view meta summaries attached to their chats"
    ON public.chat_attached_meta_summaries FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can attach meta summaries to their chats"
    ON public.chat_attached_meta_summaries FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can remove meta summaries from their chats"
    ON public.chat_attached_meta_summaries FOR DELETE
    USING (auth.uid() = user_id);

-- Usage stats policies
CREATE POLICY IF NOT EXISTS "Users can view their own usage stats"
    ON public.usage_stats FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own usage stats"
    ON public.usage_stats FOR UPDATE
    USING (auth.uid() = user_id);

-- Temp recordings policies
CREATE POLICY IF NOT EXISTS "Users can view their own temp recordings"
    ON public.temp_recordings FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can create their own temp recordings"
    ON public.temp_recordings FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own temp recordings"
    ON public.temp_recordings FOR DELETE
    USING (auth.uid() = user_id);

-- Notes to groups policies (inherit from both sides)
CREATE POLICY IF NOT EXISTS "Users can view their note-group associations"
    ON public.notes_to_groups FOR SELECT
    USING (EXISTS (
      SELECT 1 FROM public.notes WHERE id = note_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Users can create note-group associations"
    ON public.notes_to_groups FOR INSERT
    WITH CHECK (EXISTS (
      SELECT 1 FROM public.notes WHERE id = note_id AND user_id = auth.uid()
    ));

CREATE POLICY IF NOT EXISTS "Users can delete note-group associations"
    ON public.notes_to_groups FOR DELETE
    USING (EXISTS (
      SELECT 1 FROM public.notes WHERE id = note_id AND user_id = auth.uid()
    ));

-- =================================================================
-- MIGRATION COMPLETE
-- =================================================================
