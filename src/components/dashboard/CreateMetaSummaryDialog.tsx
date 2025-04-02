import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useNotes } from '@/hooks/useNotes';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { Note } from '@/types/notes';
import { Info, Loader2 } from 'lucide-react';
import { useTheme } from "@/contexts/ThemeContext";

interface CreateMetaSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateMetaSummaryDialog: React.FC<CreateMetaSummaryDialogProps> = ({ isOpen, onClose }) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { toast } = useToast();
  const { data: notes = [], isLoading: notesLoading } = useNotes('all');
  const { createMetaSummary, isCreating } = useMetaSummaries();
  
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [metaSummaryTitle, setMetaSummaryTitle] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  useEffect(() => {
    if (isOpen) {
      setSelectedNoteIds([]);
      setMetaSummaryTitle('');
      setSearchTerm('');
    }
  }, [isOpen]);
  
  const handleToggleNoteSelection = (noteId: string) => {
    if (selectedNoteIds.includes(noteId)) {
      setSelectedNoteIds(prev => prev.filter(id => id !== noteId));
    } else {
      if (selectedNoteIds.length < 3) {
        setSelectedNoteIds(prev => [...prev, noteId]);
      } else {
        toast({
          title: "Selection limit reached",
          description: "You can select a maximum of 3 notes for a meta-summary.",
          variant: "destructive",
        });
      }
    }
  };
  
  const handleCreateMetaSummary = async () => {
    if (selectedNoteIds.length === 0) {
      toast({
        title: "No notes selected",
        description: "Please select at least one note to create a meta-summary.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      await createMetaSummary({
        noteIds: selectedNoteIds,
        title: metaSummaryTitle.trim() || undefined
      });
      
      onClose();
    } catch (error) {
      console.error('Error creating meta-summary:', error);
    }
  };
  
  const filteredNotes = notes.filter(note => {
    const matchesSearch = !searchTerm || 
      note.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.summary?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col ${isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'}`}>
        <DialogHeader>
          <DialogTitle className={isDarkMode ? 'text-gray-100' : ''}>Create Meta-Summary</DialogTitle>
          <DialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-500'}>
            Select up to 3 notes to combine into a meta-summary.
          </DialogDescription>
        </DialogHeader>
        
        <div className={`mb-4 ${isDarkMode ? 'text-gray-100' : ''}`}>
          <div className="flex items-center gap-2 mb-2 text-amber-500">
            <Info className="h-4 w-4" />
            <span className="text-xs">Selected: {selectedNoteIds.length}/3 notes</span>
          </div>
          <Input
            placeholder="Title for your meta-summary (optional)"
            value={metaSummaryTitle}
            onChange={(e) => setMetaSummaryTitle(e.target.value)}
            className={`mb-4 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : ''}`}
          />
          <Input
            placeholder="Search notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : ''}`}
          />
        </div>
        
        <div className="flex-1 overflow-y-auto pr-1 mb-4">
          {notesLoading ? (
            <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <Loader2 className="animate-spin h-5 w-5 mr-2" />
              Loading notes...
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {searchTerm ? 'No matching notes found' : 'No notes available'}
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredNotes.map((note) => (
                <NotesListItem
                  key={note.id}
                  note={note}
                  isSelected={selectedNoteIds.includes(note.id)}
                  onToggle={handleToggleNoteSelection}
                  isDarkMode={isDarkMode}
                />
              ))}
            </ul>
          )}
        </div>
        
        <DialogFooter className="flex justify-between">
          <Button 
            variant={isDarkMode ? "outline" : "secondary"} 
            onClick={onClose}
            className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
            disabled={isCreating}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleCreateMetaSummary} 
            disabled={selectedNoteIds.length === 0 || isCreating}
            className={isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : ''}
          >
            {isCreating ? (
              <>
                <Loader2 className="animate-spin h-4 w-4 mr-2" />
                Creating...
              </>
            ) : 'Create Meta-Summary'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface NotesListItemProps {
  note: Note;
  isSelected: boolean;
  onToggle: (noteId: string) => void;
  isDarkMode: boolean;
}

const NotesListItem: React.FC<NotesListItemProps> = ({ note, isSelected, onToggle, isDarkMode }) => {
  return (
    <li 
      className={`
        p-3 rounded-md cursor-pointer flex items-start
        ${isSelected
          ? isDarkMode
            ? 'bg-indigo-900 border border-indigo-700'
            : 'bg-indigo-50 border border-indigo-200'
          : isDarkMode
            ? 'hover:bg-gray-700 bg-gray-800 border border-gray-700'
            : 'hover:bg-gray-100 bg-white border border-gray-200'
        }
      `}
      onClick={() => onToggle(note.id)}
    >
      <input
        type="checkbox"
        checked={isSelected}
        onChange={() => onToggle(note.id)}
        className="mr-3 mt-1"
      />
      <div>
        <h3 className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
          {note.title}
        </h3>
        <p className={`text-sm line-clamp-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          {note.summary || note.content?.slice(0, 100) || 'No content'}
        </p>
      </div>
    </li>
  );
};

export default CreateMetaSummaryDialog;
