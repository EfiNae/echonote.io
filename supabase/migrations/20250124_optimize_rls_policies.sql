-- =================================================================
-- Optimize RLS Policies - Wrap auth.uid() with SELECT
-- Date: 2025-01-24
-- Purpose: Prevent per-row re-evaluation of auth.uid()
-- Performance: Critical optimization for queries at scale
-- Reference: https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select
-- =================================================================

-- =================================================================
-- PROFILES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
    ON public.profiles FOR SELECT
    USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING ((select auth.uid()) = id);

-- =================================================================
-- NOTES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own notes" ON public.notes;
CREATE POLICY "Users can view their own notes"
    ON public.notes FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own notes" ON public.notes;
CREATE POLICY "Users can insert their own notes"
    ON public.notes FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own notes" ON public.notes;
CREATE POLICY "Users can update their own notes"
    ON public.notes FOR UPDATE
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own notes" ON public.notes;
CREATE POLICY "Users can delete their own notes"
    ON public.notes FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- NOTE_GROUPS TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own groups" ON public.note_groups;
CREATE POLICY "Users can view their own groups"
    ON public.note_groups FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own groups" ON public.note_groups;
CREATE POLICY "Users can insert their own groups"
    ON public.note_groups FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own groups" ON public.note_groups;
CREATE POLICY "Users can update their own groups"
    ON public.note_groups FOR UPDATE
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own groups" ON public.note_groups;
CREATE POLICY "Users can delete their own groups"
    ON public.note_groups FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- SHARED_NOTES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Note owners can create share links" ON public.shared_notes;
CREATE POLICY "Note owners can create share links"
    ON public.shared_notes FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.notes
            WHERE notes.id = shared_notes.note_id
            AND notes.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Note owners can manage their share links" ON public.shared_notes;
CREATE POLICY "Note owners can manage their share links"
    ON public.shared_notes FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.notes
            WHERE notes.id = shared_notes.note_id
            AND notes.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Note owners can delete their share links" ON public.shared_notes;
CREATE POLICY "Note owners can delete their share links"
    ON public.shared_notes FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.notes
            WHERE notes.id = shared_notes.note_id
            AND notes.user_id = (select auth.uid())
        )
    );

-- =================================================================
-- BRAINSTORMING_PROJECTS TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own projects" ON public.brainstorming_projects;
CREATE POLICY "Users can view their own projects"
    ON public.brainstorming_projects FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own projects" ON public.brainstorming_projects;
CREATE POLICY "Users can create their own projects"
    ON public.brainstorming_projects FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own projects" ON public.brainstorming_projects;
CREATE POLICY "Users can update their own projects"
    ON public.brainstorming_projects FOR UPDATE
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own projects" ON public.brainstorming_projects;
CREATE POLICY "Users can delete their own projects"
    ON public.brainstorming_projects FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- BRAINSTORMING_CHATS TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own brainstorming chats" ON public.brainstorming_chats;
CREATE POLICY "Users can view their own brainstorming chats"
    ON public.brainstorming_chats FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own brainstorming chats" ON public.brainstorming_chats;
CREATE POLICY "Users can create their own brainstorming chats"
    ON public.brainstorming_chats FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own brainstorming chats" ON public.brainstorming_chats;
CREATE POLICY "Users can update their own brainstorming chats"
    ON public.brainstorming_chats FOR UPDATE
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own brainstorming chats" ON public.brainstorming_chats;
CREATE POLICY "Users can delete their own brainstorming chats"
    ON public.brainstorming_chats FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- BRAINSTORMING_CHAT_MESSAGES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view messages in their chats" ON public.brainstorming_chat_messages;
CREATE POLICY "Users can view messages in their chats"
    ON public.brainstorming_chat_messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.brainstorming_chats
            WHERE brainstorming_chats.id = brainstorming_chat_messages.chat_id
            AND brainstorming_chats.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can create messages in their chats" ON public.brainstorming_chat_messages;
CREATE POLICY "Users can create messages in their chats"
    ON public.brainstorming_chat_messages FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.brainstorming_chats
            WHERE brainstorming_chats.id = brainstorming_chat_messages.chat_id
            AND brainstorming_chats.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can update messages in their chats" ON public.brainstorming_chat_messages;
CREATE POLICY "Users can update messages in their chats"
    ON public.brainstorming_chat_messages FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.brainstorming_chats
            WHERE brainstorming_chats.id = brainstorming_chat_messages.chat_id
            AND brainstorming_chats.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can delete messages in their chats" ON public.brainstorming_chat_messages;
CREATE POLICY "Users can delete messages in their chats"
    ON public.brainstorming_chat_messages FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.brainstorming_chats
            WHERE brainstorming_chats.id = brainstorming_chat_messages.chat_id
            AND brainstorming_chats.user_id = (select auth.uid())
        )
    );

-- =================================================================
-- META_SUMMARIES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own meta summaries" ON public.meta_summaries;
CREATE POLICY "Users can view their own meta summaries"
    ON public.meta_summaries FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own meta summaries" ON public.meta_summaries;
CREATE POLICY "Users can create their own meta summaries"
    ON public.meta_summaries FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own meta summaries" ON public.meta_summaries;
CREATE POLICY "Users can delete their own meta summaries"
    ON public.meta_summaries FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- CHAT_ATTACHED_NOTES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view notes attached to their chats" ON public.chat_attached_notes;
CREATE POLICY "Users can view notes attached to their chats"
    ON public.chat_attached_notes FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can attach notes to their chats" ON public.chat_attached_notes;
CREATE POLICY "Users can attach notes to their chats"
    ON public.chat_attached_notes FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can remove notes from their chats" ON public.chat_attached_notes;
CREATE POLICY "Users can remove notes from their chats"
    ON public.chat_attached_notes FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- CHAT_ATTACHED_META_SUMMARIES TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view meta summaries attached to their chats" ON public.chat_attached_meta_summaries;
CREATE POLICY "Users can view meta summaries attached to their chats"
    ON public.chat_attached_meta_summaries FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can attach meta summaries to their chats" ON public.chat_attached_meta_summaries;
CREATE POLICY "Users can attach meta summaries to their chats"
    ON public.chat_attached_meta_summaries FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can remove meta summaries from their chats" ON public.chat_attached_meta_summaries;
CREATE POLICY "Users can remove meta summaries from their chats"
    ON public.chat_attached_meta_summaries FOR DELETE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- NOTES_TO_GROUPS TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their note-group associations" ON public.notes_to_groups;
CREATE POLICY "Users can view their note-group associations"
    ON public.notes_to_groups FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.notes
            WHERE notes.id = notes_to_groups.note_id
            AND notes.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can create note-group associations" ON public.notes_to_groups;
CREATE POLICY "Users can create note-group associations"
    ON public.notes_to_groups FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.notes
            WHERE notes.id = notes_to_groups.note_id
            AND notes.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can delete note-group associations" ON public.notes_to_groups;
CREATE POLICY "Users can delete note-group associations"
    ON public.notes_to_groups FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.notes
            WHERE notes.id = notes_to_groups.note_id
            AND notes.user_id = (select auth.uid())
        )
    );

-- =================================================================
-- USAGE_STATS TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own usage stats" ON public.usage_stats;
CREATE POLICY "Users can view their own usage stats"
    ON public.usage_stats FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own usage stats" ON public.usage_stats;
CREATE POLICY "Users can update their own usage stats"
    ON public.usage_stats FOR UPDATE
    USING ((select auth.uid()) = user_id);

-- =================================================================
-- TEMP_RECORDINGS TABLE POLICIES
-- =================================================================

DROP POLICY IF EXISTS "Users can view their own temp recordings" ON public.temp_recordings;
CREATE POLICY "Users can view their own temp recordings"
    ON public.temp_recordings FOR SELECT
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own temp recordings" ON public.temp_recordings;
CREATE POLICY "Users can create their own temp recordings"
    ON public.temp_recordings FOR INSERT
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own temp recordings" ON public.temp_recordings;
CREATE POLICY "Users can delete their own temp recordings"
    ON public.temp_recordings FOR DELETE
    USING ((select auth.uid()) = user_id);
