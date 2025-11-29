
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotes } from '@/hooks/useNotes';
import { Note } from '@/types/notes';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { Card } from '@/components/ui/card';
import { Check, Loader2, Layers, Calendar, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

interface CreateMetaSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateMetaSummaryDialog: React.FC<CreateMetaSummaryDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const { data: allNotes = [], isLoading: notesLoading } = useNotes('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const { createMetaSummary, isCreating } = useMetaSummaries();

  // Helper to format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Helper to get word count
  const getWordCount = (text?: string) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).length;
  };
  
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
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col bg-card border-border/60">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Layers className="h-6 w-6 text-primary" />
            <div>
              <DialogTitle className="font-display text-foreground">Create Meta-Summary</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Select up to 3 notes to combine into a synthesized meta-summary.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Title input with gradient focus */}
        <div className="mb-4">
          <label htmlFor="title" className="block mb-2 text-sm font-semibold text-foreground">
            Meta-Summary Title
          </label>
          <div className="relative group/input">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 rounded-xl opacity-0 group-focus-within/input:opacity-100 blur transition-all duration-300" />
            <Input
              id="title"
              placeholder="Enter a title for your meta-summary"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="relative h-11 bg-surface/80 backdrop-blur-sm border-border/60 text-foreground placeholder:text-muted-foreground rounded-xl focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all duration-300"
            />
          </div>
        </div>
        
        {/* Search input with gradient focus */}
        <div className="mb-4">
          <label htmlFor="search" className="block mb-2 text-sm font-semibold text-foreground">
            Search Notes
          </label>
          <div className="relative group/search">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 rounded-xl opacity-0 group-focus-within/search:opacity-100 blur transition-all duration-300" />
            <Input
              id="search"
              placeholder="Search by title or content"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="relative h-11 bg-surface/80 backdrop-blur-sm border-border/60 text-foreground placeholder:text-muted-foreground rounded-xl focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all duration-300"
            />
          </div>
        </div>

        {/* Selection counter */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 border border-primary/20">
            <Check className="h-3.5 w-3.5 text-primary" />
            <span className="text-sm font-semibold text-primary">
              Selected: {selectedNoteIds.length}/3
            </span>
          </div>
          {selectedNoteIds.length === 3 && (
            <span className="text-xs text-muted-foreground">
              Maximum notes selected
            </span>
          )}
        </div>
        
        {/* Notes list */}
        <div className="flex-1 overflow-y-auto pr-1 mb-4">
          {notesLoading ? (
            <div className="flex justify-center items-center py-12 text-muted-foreground">
              <Loader2 className="animate-spin mr-2 h-5 w-5" />
              <span>Loading notes...</span>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="flex justify-center py-12 text-center text-muted-foreground">
              <div>
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>{searchTerm ? 'No matching notes found' : 'No notes available'}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((note, index) => {
                const isSelected = selectedNoteIds.includes(note.id);
                const wordCount = getWordCount(note.summary || note.content);

                return (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03, duration: 0.2 }}
                    className="relative group"
                  >
                    {/* Gradient glow on hover */}
                    <div className={`absolute -inset-0.5 rounded-xl opacity-0 group-hover:opacity-100 blur transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-r from-primary/40 via-primary/50 to-primary/40'
                        : 'bg-gradient-to-r from-primary/20 via-primary/30 to-primary/20'
                    }`} />

                    {/* Note card */}
                    <Card
                      className={`relative p-4 cursor-pointer transition-all duration-300 border ${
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

                      <div className="flex items-start gap-3">
                        {/* Checkbox */}
                        <div className="mt-0.5">
                          <div className={`relative w-5 h-5 rounded border-2 transition-all duration-300 flex items-center justify-center ${
                            isSelected
                              ? 'bg-primary border-primary scale-110'
                              : 'bg-surface border-border group-hover:border-primary/60'
                          }`}>
                            {isSelected && (
                              <Check size={12} className="text-primary-foreground" />
                            )}
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1">
                          <h3 className={`font-semibold mb-1 transition-colors duration-300 ${
                            isSelected ? 'text-primary' : 'text-foreground group-hover:text-primary'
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
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
        
        <DialogFooter className="flex justify-between gap-3">
          {/* Cancel button */}
          <div className="relative group/btn">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-primary/10 rounded-xl opacity-0 group-hover/btn:opacity-100 blur transition-all duration-300" />
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isCreating}
              className="relative h-11 px-5 bg-surface/80 backdrop-blur-sm border-border/60 hover:border-primary/40 hover:bg-surface text-foreground font-medium shadow-sm hover:shadow-md transition-all duration-300 rounded-xl disabled:opacity-50"
            >
              Cancel
            </Button>
          </div>

          {/* Create button with gradient */}
          <div className="relative group/btn">
            <div className={`absolute -inset-0.5 rounded-xl opacity-70 group-hover/btn:opacity-100 blur transition-all duration-300 ${
              selectedNoteIds.length === 0 || !title.trim() || isCreating
                ? 'bg-gradient-to-r from-muted/20 to-muted/20'
                : 'bg-gradient-to-r from-primary/60 via-primary to-primary/60'
            }`} />
            <Button
              onClick={handleCreateMetaSummary}
              disabled={selectedNoteIds.length === 0 || !title.trim() || isCreating}
              className="relative h-11 px-5 bg-gradient-to-br from-primary via-primary to-primary/90 hover:from-primary-hover hover:via-primary-hover hover:to-primary-hover text-primary-foreground font-semibold shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed border-0"
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Layers className="mr-2 h-4 w-4" />
                  <span>Create Meta-Summary</span>
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
