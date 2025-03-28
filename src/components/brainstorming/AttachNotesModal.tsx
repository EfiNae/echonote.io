
import { useState, useEffect } from 'react';
import { useNotes } from '@/hooks/useNotes';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Note } from '@/types/notes';
import { Check, FileText } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AttachNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAttach: (noteIds: string[]) => Promise<void>;
  existingNoteIds?: string[];
  maxNotes?: number;
}

export const AttachNotesModal = ({
  isOpen,
  onClose,
  onAttach,
  existingNoteIds = [],
  maxNotes = 3,
}: AttachNotesModalProps) => {
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: notes = [], isLoading } = useNotes('all');
  
  // Filter out notes that are already attached
  const availableNotes = notes.filter(note => !existingNoteIds.includes(note.id));

  // Initialize selected notes
  useEffect(() => {
    setSelectedNoteIds([]);
  }, [isOpen]);

  const toggleNoteSelection = (noteId: string) => {
    if (selectedNoteIds.includes(noteId)) {
      setSelectedNoteIds(selectedNoteIds.filter(id => id !== noteId));
    } else {
      if (selectedNoteIds.length >= maxNotes) {
        toast({
          title: "Maximum notes reached",
          description: `You can only select up to ${maxNotes} notes`,
          variant: "destructive",
        });
        return;
      }
      setSelectedNoteIds([...selectedNoteIds, noteId]);
    }
  };

  const handleAttach = async () => {
    if (selectedNoteIds.length === 0) {
      toast({
        title: "No notes selected",
        description: "Please select at least one note to attach",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onAttach(selectedNoteIds);
      onClose();
    } catch (error) {
      console.error('Error attaching notes:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Attach Notes</DialogTitle>
          <DialogDescription>
            Select up to {maxNotes} notes to add context to your brainstorming session.
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-[400px] overflow-y-auto my-4">
          {isLoading ? (
            <div className="flex justify-center p-4">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : availableNotes.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              No notes available to attach
            </div>
          ) : (
            <div className="space-y-2">
              {availableNotes.map((note) => (
                <div
                  key={note.id}
                  className={`flex items-center p-3 rounded-md cursor-pointer border ${
                    selectedNoteIds.includes(note.id)
                      ? 'bg-primary/10 border-primary'
                      : 'bg-white hover:bg-gray-50 border-gray-200'
                  }`}
                  onClick={() => toggleNoteSelection(note.id)}
                >
                  <div className="mr-3">
                    {selectedNoteIds.includes(note.id) ? (
                      <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    ) : (
                      <FileText className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{note.title}</h4>
                    <p className="text-xs text-gray-500 truncate">
                      {note.summary || note.content?.substring(0, 60) || "No content"}...
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <DialogFooter>
          <div className="flex justify-between w-full">
            <div className="text-sm text-gray-500">
              Selected: {selectedNoteIds.length}/{maxNotes}
            </div>
            <div className="space-x-2">
              <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleAttach} disabled={selectedNoteIds.length === 0 || isSubmitting}>
                {isSubmitting ? (
                  <>
                    <span className="animate-spin mr-2 h-4 w-4 border-2 border-t-transparent border-white rounded-full"></span>
                    Attaching...
                  </>
                ) : (
                  "Attach Selected Notes"
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
