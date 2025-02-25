
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Note, NoteGroup } from "@/types/notes";
import { useToast } from "@/components/ui/use-toast";

export const useNotes = (groupId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: notes, isLoading: isLoadingNotes } = useQuery({
    queryKey: ["notes", groupId],
    queryFn: async () => {
      let query = supabase
        .from("notes")
        .select(`
          *,
          notes_to_groups!inner(group_id)
        `);

      if (groupId) {
        query = query.eq("notes_to_groups.group_id", groupId);
      }

      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) throw error;
      return data as Note[];
    },
  });

  const { data: groups, isLoading: isLoadingGroups } = useQuery({
    queryKey: ["noteGroups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("note_groups")
        .select("*")
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data as NoteGroup[];
    },
  });

  const { data: usageStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["usageStats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("usage_stats")
        .select("*")
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  const createNoteMutation = useMutation({
    mutationFn: async ({ title, type, content }: Partial<Note>) => {
      const { data, error } = await supabase
        .from("notes")
        .insert([{ title, type, content }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast({
        title: "Note created",
        description: "Your note has been created successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Note> & { id: string }) => {
      const { data, error } = await supabase
        .from("notes")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast({
        title: "Note updated",
        description: "Your note has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("notes")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast({
        title: "Note deleted",
        description: "Your note has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    },
  });

  return {
    notes,
    groups,
    usageStats,
    isLoading: isLoadingNotes || isLoadingGroups || isLoadingStats,
    createNote: createNoteMutation.mutate,
    updateNote: updateNoteMutation.mutate,
    deleteNote: deleteNoteMutation.mutate,
  };
};
