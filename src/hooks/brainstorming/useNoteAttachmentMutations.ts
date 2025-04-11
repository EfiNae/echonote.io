
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addNotesToBrainstormingChat, removeNoteFromChat } from '@/services/brainstormingService';
import { toast } from "@/hooks/use-toast";

export const useNoteAttachmentMutations = () => {
  const queryClient = useQueryClient();

  // Mutation for attaching notes to a chat
  const attachNotesMutation = useMutation({
    mutationFn: ({ chatId, noteIds }: { chatId: string; noteIds: string[] }) => {
      console.log(`Attaching notes: ${noteIds.join(', ')} to chat: ${chatId}`);
      return addNotesToBrainstormingChat({ chatId, noteIds });
    },
    onSuccess: (_, variables) => {
      // Invalidate relevant queries to refetch data
      queryClient.invalidateQueries({ queryKey: ['chatNotes', variables.chatId] });
      queryClient.invalidateQueries({ queryKey: ['brainstormingChat', variables.chatId] });
      
      toast({
        title: "Notes attached",
        description: `Successfully attached ${variables.noteIds.length} note(s) to the chat.`,
      });
    },
    onError: (error) => {
      console.error('Error attaching notes:', error);
      toast({
        title: "Error",
        description: "Failed to attach notes to the chat.",
        variant: "destructive",
      });
    }
  });

  // Mutation for detaching a note from a chat
  const detachNoteMutation = useMutation({
    mutationFn: ({ chatId, noteId }: { chatId: string; noteId: string }) => {
      console.log(`Detaching note: ${noteId} from chat: ${chatId}`);
      return removeNoteFromChat({ chatId, noteId });
    },
    onSuccess: (_, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['chatNotes', variables.chatId] });
      queryClient.invalidateQueries({ queryKey: ['brainstormingChat', variables.chatId] });
      
      toast({
        title: "Note removed",
        description: "Successfully detached the note from the chat.",
      });
    },
    onError: (error) => {
      console.error('Error detaching note:', error);
      toast({
        title: "Error",
        description: "Failed to detach the note from the chat.",
        variant: "destructive",
      });
    }
  });

  return {
    // Return both the original function names and the new ones for compatibility
    attachNotes: attachNotesMutation.mutate,
    addNotesToChat: attachNotesMutation.mutate, // Alias for backward compatibility
    detachNote: detachNoteMutation.mutate,
    removeNoteFromChat: detachNoteMutation.mutate, // Alias for backward compatibility
    isAttaching: attachNotesMutation.isPending,
    isAddingNotes: attachNotesMutation.isPending, // Alias for backward compatibility
    isDetaching: detachNoteMutation.isPending,
    isRemovingNote: detachNoteMutation.isPending // Alias for backward compatibility
  };
};
