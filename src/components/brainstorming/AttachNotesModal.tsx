
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotes } from '@/hooks/useNotes';
import { Note } from '@/types/notes';
import { Search } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

interface AttachNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAttach: (noteIds: string[]) => void;
  existingNoteIds?: string[];
  maxNotes?: number;
}

export const AttachNotesModal: React.FC<AttachNotesModalProps> = ({
  isOpen,
  onClose,
  onAttach,
  existingNoteIds = [],
  maxNotes = 3
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const { data: allNotes = [], isLoading } = useNotes('all');
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  
  // Reset selections when the modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedNoteIds([]);
      setSearchTerm('');
    }
  }, [isOpen]);
  
  // Filter notes based on search term and already attached notes
  useEffect(() => {
    if (allNotes) {
      const filtered = allNotes
        .filter(note => !existingNoteIds.includes(note.id)) // Exclude already attached notes
        .filter(note => 
          note.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          note.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          note.summary?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      
      setFilteredNotes(filtered);
    }
  }, [allNotes, searchTerm, existingNoteIds]);
  
  const toggleNoteSelection = (noteId: string) => {
    setSelectedNoteIds(prev => {
      if (prev.includes(noteId)) {
        return prev.filter(id => id !== noteId);
      }
      
      // Check if we've reached the maximum number of notes
      if (prev.length + existingNoteIds.length >= maxNotes) {
        return prev;
      }
      
      return [...prev, noteId];
    });
  };
  
  const handleAttach = () => {
    onAttach(selectedNoteIds);
    onClose();
  };
  
  const remainingSlots = maxNotes - existingNoteIds.length;
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col ${isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'}`}>
        <DialogHeader>
          <DialogTitle className={isDarkMode ? 'text-gray-100' : ''}>Attach Notes</DialogTitle>
          <DialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-500'}>
            {remainingSlots > 0
              ? `Select up to ${remainingSlots} note${remainingSlots !== 1 ? 's' : ''} to attach to this chat.`
              : 'Maximum number of notes already attached.'}
          </DialogDescription>
        </DialogHeader>
        
        {remainingSlots > 0 ? (
          <>
            {/* Search input */}
            <div className={`relative mb-4 ${isDarkMode ? 'text-gray-100' : ''}`}>
              <Search className={`absolute left-2 top-2.5 h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
              <Input
                placeholder="Search notes..."
                className={`pl-8 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : ''}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Notes list */}
            <div className="flex-1 overflow-y-auto pr-1 mb-4">
              {isLoading ? (
                <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Loading notes...
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {searchTerm ? 'No matching notes found' : 'No notes available to attach'}
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredNotes.map((note) => (
                    <li 
                      key={note.id} 
                      className={`
                        p-3 rounded-md cursor-pointer flex items-start
                        ${selectedNoteIds.includes(note.id)
                          ? isDarkMode
                            ? 'bg-indigo-900 border border-indigo-700'
                            : 'bg-indigo-50 border border-indigo-200'
                          : isDarkMode
                            ? 'hover:bg-gray-700 bg-gray-800 border border-gray-700'
                            : 'hover:bg-gray-100 bg-white border border-gray-200'
                        }
                      `}
                      onClick={() => toggleNoteSelection(note.id)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedNoteIds.includes(note.id)}
                        onChange={() => toggleNoteSelection(note.id)}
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
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className={`py-6 text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            You've reached the maximum limit of {maxNotes} notes for this chat.
            Remove some notes to add new ones.
          </div>
        )}
        
        <DialogFooter className="flex justify-between">
          <Button 
            variant={isDarkMode ? "outline" : "secondary"} 
            onClick={onClose}
            className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleAttach} 
            disabled={selectedNoteIds.length === 0 || remainingSlots <= 0}
            className={isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : ''}
          >
            Attach {selectedNoteIds.length > 0 ? `(${selectedNoteIds.length})` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
