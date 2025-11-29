import { supabase } from '@/integrations/supabase/client';
import type { Group } from '@/types/notes';

/**
 * Fetch all note groups for the current user
 */
export const getGroups = async (): Promise<Group[]> => {
  const { data, error } = await supabase
    .from('note_groups')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching groups:', error);
    throw error;
  }

  return data as Group[];
};

/**
 * Get a single group by ID
 */
export const getGroupById = async (groupId: string): Promise<Group | null> => {
  const { data, error } = await supabase
    .from('note_groups')
    .select('*')
    .eq('id', groupId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching group:', error);
    throw error;
  }

  return data as Group | null;
};

/**
 * Create a new note group
 */
export const createGroup = async (
  userId: string,
  name: string,
  description?: string
): Promise<Group> => {
  const { data, error } = await supabase
    .from('note_groups')
    .insert({
      user_id: userId,
      name,
      description
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating group:', error);
    throw error;
  }

  console.log('Group created successfully:', data);
  return data as Group;
};

/**
 * Update an existing group
 */
export const updateGroup = async (
  groupId: string,
  updates: { name?: string; description?: string }
): Promise<Group> => {
  const { data, error } = await supabase
    .from('note_groups')
    .update(updates)
    .eq('id', groupId)
    .select()
    .single();

  if (error) {
    console.error('Error updating group:', error);
    throw error;
  }

  console.log('Group updated successfully:', data);
  return data as Group;
};

/**
 * Delete a group
 */
export const deleteGroup = async (groupId: string): Promise<void> => {
  const { error } = await supabase
    .from('note_groups')
    .delete()
    .eq('id', groupId);

  if (error) {
    console.error('Error deleting group:', error);
    throw error;
  }

  console.log('Group deleted successfully');
};

/**
 * Add a note to a group
 */
export const addNoteToGroup = async (
  noteId: string,
  groupId: string
): Promise<void> => {
  const { error } = await supabase
    .from('notes_to_groups')
    .insert({
      note_id: noteId,
      group_id: groupId
    });

  if (error) {
    console.error('Error adding note to group:', error);
    throw error;
  }

  console.log('Note added to group successfully');
};

/**
 * Remove a note from a group
 */
export const removeNoteFromGroup = async (
  noteId: string,
  groupId: string
): Promise<void> => {
  const { error } = await supabase
    .from('notes_to_groups')
    .delete()
    .eq('note_id', noteId)
    .eq('group_id', groupId);

  if (error) {
    console.error('Error removing note from group:', error);
    throw error;
  }

  console.log('Note removed from group successfully');
};

/**
 * Get all notes in a specific group
 */
export const getNotesInGroup = async (groupId: string): Promise<string[]> => {
  const { data, error } = await supabase
    .from('notes_to_groups')
    .select('note_id')
    .eq('group_id', groupId);

  if (error) {
    console.error('Error fetching notes in group:', error);
    throw error;
  }

  return data.map(item => item.note_id);
};
