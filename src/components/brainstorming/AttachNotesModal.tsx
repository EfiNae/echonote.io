
import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotes } from '@/hooks/useNotes';
import { Note } from '@/types/notes';
import { Search, Calendar, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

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
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const { data: allNotes = [], isLoading } = useNotes('all');

  // Reset selections when the modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedNoteIds([]);
      setSearchTerm('');
    }
  }, [isOpen]);

  // Filter notes based on search term and already attached notes using useMemo
  const filteredNotes = useMemo(() => {
    if (!allNotes) return [];

    return allNotes
      .filter(note => !existingNoteIds.includes(note.id)) // Exclude already attached notes
      .filter(note =>
        note.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.summary?.toLowerCase().includes(searchTerm.toLowerCase())
      );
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

  // Helper functions for metadata
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getWordCount = (text?: string) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).length;
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col bg-card text-card-foreground border-border">
        <DialogHeader>
          <DialogTitle className="font-display text-card-foreground">Attach Notes</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {remainingSlots > 0
              ? `Select up to ${remainingSlots} note${remainingSlots !== 1 ? 's' : ''} to attach to this chat.`
              : 'Maximum number of notes already attached.'}
          </DialogDescription>
        </DialogHeader>

        {remainingSlots > 0 ? (
          <>
            {/* Search input with gradient focus effect */}
            <div className="relative mb-4 group/search">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 rounded-xl opacity-0 group-focus-within/search:opacity-100 blur transition-all duration-300" />
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within/search:text-primary transition-colors duration-300 z-10" />
                <Input
                  placeholder="Search notes..."
                  className="pl-10 pr-4 h-11 bg-surface/80 backdrop-blur-sm border-border/60 text-foreground placeholder:text-muted-foreground rounded-xl focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all duration-300"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Notes list */}
            <div className="flex-1 overflow-y-auto pr-1 mb-4">
              {isLoading ? (
                <div className="flex justify-center py-8 text-muted-foreground">
                  Loading notes...
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="flex justify-center py-8 text-muted-foreground">
                  {searchTerm ? 'No matching notes found' : 'No notes available to attach'}
                </div>
              ) : (
                <ul className="space-y-3">
                  {filteredNotes.map((note, index) => {
                    const isSelected = selectedNoteIds.includes(note.id);
                    const wordCount = getWordCount(note.summary || note.content);

                    return (
                      <motion.li
                        key={note.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03, duration: 0.2 }}
                        className="group relative"
                      >
                        {/* Gradient glow effect on hover */}
                        <div className={`absolute -inset-0.5 rounded-xl opacity-0 group-hover:opacity-100 blur transition-all duration-300 ${
                          isSelected
                            ? 'bg-gradient-to-r from-primary/40 via-primary/50 to-primary/40'
                            : 'bg-gradient-to-r from-primary/20 via-primary/30 to-primary/20'
                        }`} />

                        {/* Note card */}
                        <div
                          className={`relative p-4 rounded-xl cursor-pointer flex items-start transition-all duration-300 border ${
                            isSelected
                              ? 'bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 border-primary shadow-md'
                              : 'bg-gradient-to-br from-card via-surface/50 to-card hover:border-primary/40 border-border/60 shadow-sm hover:shadow-md'
                          }`}
                          onClick={() => toggleNoteSelection(note.id)}
                        >
                          {/* Selection indicator bar */}
                          {isSelected && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-12 rounded-r-full bg-gradient-to-b from-primary/80 to-primary" />
                          )}

                          {/* Checkbox */}
                          <div className="mr-3 mt-1">
                            <div className={`relative w-5 h-5 rounded border-2 transition-all duration-300 flex items-center justify-center ${
                              isSelected
                                ? 'bg-primary border-primary scale-110'
                                : 'bg-surface border-border group-hover:border-primary/60'
                            }`}>
                              {isSelected && (
                                <svg className="w-3 h-3 text-primary-foreground" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24" stroke="currentColor">
                                  <path d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                          </div>

                          {/* Content */}
                          <div className="flex-1 pl-2">
                            <h3 className={`font-semibold mb-1 transition-colors duration-300 ${
                              isSelected ? 'text-primary' : 'text-card-foreground group-hover:text-primary'
                            }`}>
                              {note.title}
                            </h3>

                            <p className="text-sm line-clamp-2 text-muted-foreground mb-2">
                              {note.summary || note.content?.slice(0, 100) || 'No content'}
                            </p>

                            {/* Metadata */}
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>{formatDate(note.created_at)}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                <span>{wordCount} words</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className="py-6 text-center text-muted-foreground">
            You've reached the maximum limit of {maxNotes} notes for this chat.
            Remove some notes to add new ones.
          </div>
        )}

        <DialogFooter className="flex justify-between gap-3">
          {/* Cancel button */}
          <div className="relative group/btn">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-primary/10 rounded-xl opacity-0 group-hover/btn:opacity-100 blur transition-all duration-300" />
            <Button
              variant="outline"
              onClick={onClose}
              className="relative h-11 px-5 bg-surface/80 backdrop-blur-sm border-border/60 hover:border-primary/40 hover:bg-surface text-foreground font-medium shadow-sm hover:shadow-md transition-all duration-300 rounded-xl"
            >
              Cancel
            </Button>
          </div>

          {/* Attach button with gradient */}
          <div className="relative group/btn">
            <div className={`absolute -inset-0.5 rounded-xl opacity-70 group-hover/btn:opacity-100 blur transition-all duration-300 ${
              selectedNoteIds.length === 0 || remainingSlots <= 0
                ? 'bg-gradient-to-r from-muted/20 to-muted/20'
                : 'bg-gradient-to-r from-primary/60 via-primary to-primary/60'
            }`} />
            <Button
              onClick={handleAttach}
              disabled={selectedNoteIds.length === 0 || remainingSlots <= 0}
              className="relative h-11 px-5 bg-gradient-to-br from-primary via-primary to-primary/90 hover:from-primary-hover hover:via-primary-hover hover:to-primary-hover text-primary-foreground font-semibold shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed border-0"
            >
              Attach {selectedNoteIds.length > 0 ? `(${selectedNoteIds.length})` : ''}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
