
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
import { Check, FileText, AlertTriangle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useTheme } from '@/contexts/ThemeContext';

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
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: notes = [], isLoading } = useNotes('all');
  
  // Filter out notes that are already attached
  const availableNotes = notes.filter(note => !existingNoteIds.includes(note.id));

  // Initialize selected notes
  useEffect(() => {
    setSelectedNoteIds([]);
  }, [isOpen]);

  // Check if maximum notes limit is reached
  const isMaxLimitReached = existingNoteIds.length >= maxNotes;
  const remainingSlots = Math.max(0, maxNotes - existingNoteIds.length);

  const toggleNoteSelection = (noteId: string) => {
    if (selectedNoteIds.includes(noteId)) {
      setSelectedNoteIds(selectedNoteIds.filter(id => id !== noteId));
    } else {
      if (selectedNoteIds.length >= remainingSlots) {
        toast({
          title: "Maximum notes reached",
          description: `You can only attach up to ${maxNotes} notes total`,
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

    if (existingNoteIds.length + selectedNoteIds.length > maxNotes) {
      toast({
        title: "Too many notes",
        description: `You can only attach up to ${maxNotes} notes total`,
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
      <DialogContent className={`sm:max-w-md ${isDarkMode ? 'bg-gray-800 text-white border-gray-700' : ''}`}>
        <DialogHeader>
          <DialogTitle className={isDarkMode ? 'text-white' : ''}>Attach Notes</DialogTitle>
          <DialogDescription className={isDarkMode ? 'text-gray-300' : ''}>
            {isMaxLimitReached ? (
              <div className="flex items-center text-amber-500 gap-2">
                <AlertTriangle className="h-5 w-5" />
                <span>Maximum of {maxNotes} notes already attached. Remove some notes before adding more.</span>
              </div>
            ) : (
              <span>Select up to {remainingSlots} more notes to add context to your brainstorming session.</span>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-[400px] overflow-y-auto my-4">
          {isLoading ? (
            <div className="flex justify-center p-4">
              <div className={`animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 ${isDarkMode ? 'border-white' : 'border-primary'}`}></div>
            </div>
          ) : isMaxLimitReached ? (
            <div className={`text-center py-6 ${isDarkMode ? 'text-amber-400' : 'text-amber-500'}`}>
              You've reached the maximum of {maxNotes} attached notes.
            </div>
          ) : availableNotes.length === 0 ? (
            <div className={`text-center py-6 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              No notes available to attach
            </div>
          ) : (
            <div className="space-y-2">
              {availableNotes.map((note) => (
                <div
                  key={note.id}
                  className={`flex items-center p-3 rounded-md ${!isMaxLimitReached ? 'cursor-pointer' : 'opacity-50'} 
                    ${isDarkMode 
                      ? selectedNoteIds.includes(note.id)
                        ? 'bg-gray-700 border-primary border'
                        : 'bg-gray-700 hover:bg-gray-600 border border-gray-600' 
                      : selectedNoteIds.includes(note.id)
                        ? 'bg-primary/10 border-primary border'
                        : 'bg-white hover:bg-gray-50 border-gray-200 border'
                    }`}
                  onClick={() => !isMaxLimitReached && toggleNoteSelection(note.id)}
                >
                  <div className="mr-3">
                    {selectedNoteIds.includes(note.id) ? (
                      <div className={`h-5 w-5 rounded-full ${isDarkMode ? 'bg-primary/70' : 'bg-primary'} flex items-center justify-center`}>
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    ) : (
                      <FileText className={`h-5 w-5 ${isDarkMode ? 'text-gray-300' : 'text-gray-400'}`} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={`font-medium text-sm ${isDarkMode ? 'text-white' : ''}`}>{note.title}</h4>
                    <p className={`text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-500'} truncate`}>
                      {note.summary || note.content?.substring(0, 60) || "No content"}...
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <DialogFooter className={isDarkMode ? 'border-t border-gray-700 pt-4' : ''}>
          <div className="flex justify-between w-full">
            <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
              <span className={existingNoteIds.length >= maxNotes ? `${isDarkMode ? 'text-amber-400' : 'text-amber-500'} font-medium` : ""}>
                Total: {existingNoteIds.length}/{maxNotes} notes attached
              </span>
              {remainingSlots > 0 && (
                <span> ({selectedNoteIds.length}/{remainingSlots} selected)</span>
              )}
            </div>
            <div className="space-x-2">
              <Button 
                variant={isDarkMode ? "outline" : "outline"}
                className={isDarkMode ? "border-gray-600 text-gray-200 hover:bg-gray-700" : ""}
                onClick={onClose} 
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleAttach} 
                disabled={selectedNoteIds.length === 0 || isSubmitting || isMaxLimitReached}
                className={isDarkMode ? "bg-primary hover:bg-primary/80" : ""}
              >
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
