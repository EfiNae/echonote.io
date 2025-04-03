
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotes } from '@/hooks/useNotes';
import { Note } from '@/types/notes';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { Card } from '@/components/ui/card';
import { Check, Loader2 } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

interface CreateMetaSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateMetaSummaryDialog: React.FC<CreateMetaSummaryDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [title, setTitle] = useState('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const { data: allNotes = [], isLoading: notesLoading } = useNotes('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const { createMetaSummary, isCreating } = useMetaSummaries();
  
  // Reset dialog state when opened
  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setSelectedNoteIds([]);
      setSearchTerm('');
    }
  }, [isOpen]);
  
  // Filter notes based on search term
  useEffect(() => {
    if (allNotes) {
      const filtered = allNotes.filter(note => 
        note.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.summary?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      setFilteredNotes(filtered);
    }
  }, [allNotes, searchTerm]);
  
  const toggleNoteSelection = (noteId: string) => {
    setSelectedNoteIds(prev => {
      if (prev.includes(noteId)) {
        return prev.filter(id => id !== noteId);
      }
      
      // Maximum of 3 notes
      if (prev.length >= 3) {
        return prev;
      }
      
      return [...prev, noteId];
    });
  };
  
  const handleCreateMetaSummary = async () => {
    if (!title.trim() || selectedNoteIds.length === 0) {
      return;
    }
    
    try {
      await createMetaSummary({
        noteIds: selectedNoteIds,
        title: title.trim()
      });
      
      onClose();
    } catch (error) {
      console.error('Error creating meta-summary:', error);
    }
  };
  
  const maxNotesReached = selectedNoteIds.length >= 3;
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col ${isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'}`}>
        <DialogHeader>
          <DialogTitle className={isDarkMode ? 'text-gray-100' : ''}>Create Meta-Summary</DialogTitle>
          <DialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-500'}>
            Select up to 3 notes to combine into a meta-summary.
          </DialogDescription>
        </DialogHeader>
        
        {/* Title input */}
        <div className="mb-4">
          <label htmlFor="title" className={`block mb-1 text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
            Meta-Summary Title
          </label>
          <Input
            id="title"
            placeholder="Enter a title for your meta-summary"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : ''}
          />
        </div>
        
        {/* Search input */}
        <div className="mb-2">
          <label htmlFor="search" className={`block mb-1 text-sm font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
            Search Notes
          </label>
          <Input
            id="search"
            placeholder="Search by title or content"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : ''}
          />
        </div>
        
        <div className="mb-2">
          <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Selected: {selectedNoteIds.length}/3
          </p>
        </div>
        
        {/* Notes list */}
        <div className="flex-1 overflow-y-auto pr-1 mb-4">
          {notesLoading ? (
            <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <Loader2 className="animate-spin mr-2" />
              Loading notes...
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {searchTerm ? 'No matching notes found' : 'No notes available'}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredNotes.map((note) => {
                const isSelected = selectedNoteIds.includes(note.id);
                return (
                  <Card 
                    key={note.id} 
                    className={`
                      p-3 cursor-pointer transition-colors duration-200
                      ${isSelected 
                        ? isDarkMode
                          ? 'bg-indigo-900 border-indigo-700'
                          : 'bg-indigo-50 border-indigo-200'
                        : isDarkMode
                          ? 'bg-gray-800 border-gray-700 hover:bg-gray-700'
                          : 'bg-white hover:bg-gray-50'
                      }
                    `}
                    onClick={() => toggleNoteSelection(note.id)}
                  >
                    <div className="flex items-start">
                      <div className={`w-6 h-6 mr-3 flex items-center justify-center rounded-full border ${
                        isSelected 
                          ? isDarkMode 
                            ? 'bg-indigo-600 border-indigo-400' 
                            : 'bg-indigo-600 border-indigo-600'
                          : isDarkMode
                            ? 'border-gray-500'
                            : 'border-gray-300'
                      }`}>
                        {isSelected && <Check size={14} className="text-white" />}
                      </div>
                      <div>
                        <h3 className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                          {note.title}
                        </h3>
                        <p className={`text-sm line-clamp-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          {note.summary || note.content?.slice(0, 100) || 'No content'}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
        
        <DialogFooter className="flex justify-between">
          <Button 
            variant={isDarkMode ? "outline" : "secondary"} 
            onClick={onClose}
            className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleCreateMetaSummary} 
            disabled={selectedNoteIds.length === 0 || !title.trim() || isCreating}
            className={isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : ''}
          >
            {isCreating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : 'Create Meta-Summary'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
