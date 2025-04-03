
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, ChevronLeft, Trash2 } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { MetaSummary } from '@/services/metaSummaryService';
import { Note } from '@/types/notes';
import { formatDashboardDate } from '@/utils/date';
import { formatSummary } from '@/utils/summaryFormatting';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface MetaSummaryDialogProps {
  metaSummaryId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MetaSummaryDialog: React.FC<MetaSummaryDialogProps> = ({ 
  metaSummaryId, 
  open, 
  onOpenChange 
}) => {
  const { theme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isDarkMode = theme === 'dark';
  const [metaSummary, setMetaSummary] = useState<MetaSummary | null>(null);
  const [sourceNotes, setSourceNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewMode, setViewMode] = useState<'summary' | 'sources'>('summary');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  useEffect(() => {
    const fetchMetaSummary = async () => {
      if (!metaSummaryId || !open) {
        setMetaSummary(null);
        setSourceNotes([]);
        return;
      }
      
      setIsLoading(true);
      setViewMode('summary');
      
      try {
        // Fetch the meta summary
        const { data: metaSummaryData, error: metaSummaryError } = await supabase
          .from('meta_summaries')
          .select('*')
          .eq('id', metaSummaryId)
          .single();
          
        if (metaSummaryError) {
          throw metaSummaryError;
        }
        
        setMetaSummary(metaSummaryData as MetaSummary);
        
        // Fetch the source notes
        if (metaSummaryData.summaries_included && metaSummaryData.summaries_included.length > 0) {
          const { data: notesData, error: notesError } = await supabase
            .from('notes')
            .select('id, title, summary, content, created_at, is_rtl, language')
            .in('id', metaSummaryData.summaries_included);
            
          if (notesError) {
            throw notesError;
          }
          
          setSourceNotes(notesData as Note[]);
        }
      } catch (error) {
        console.error('Error fetching meta summary:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchMetaSummary();
  }, [metaSummaryId, open]);
  
  const handleDeleteMetaSummary = async () => {
    if (!metaSummaryId) return;
    
    try {
      setIsDeleting(true);
      
      // Delete the meta summary
      const { error } = await supabase
        .from('meta_summaries')
        .delete()
        .eq('id', metaSummaryId);
        
      if (error) throw error;
      
      // Close dialogs
      setShowDeleteDialog(false);
      onOpenChange(false);
      
      // Invalidate queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ['meta-summaries'] });
      
      toast({
        title: "Meta-summary deleted",
        description: "The meta-summary has been successfully deleted",
      });
    } catch (error) {
      console.error('Error deleting meta-summary:', error);
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: "Failed to delete the meta-summary",
      });
    } finally {
      setIsDeleting(false);
    }
  };
  
  if (!open) return null;
  
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={`sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col ${isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'}`}>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className={`animate-spin h-8 w-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
            </div>
          ) : metaSummary ? (
            <>
              <DialogHeader className="space-y-2">
                <div className="flex items-center justify-between">
                  {viewMode === 'sources' && (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setViewMode('summary')}
                      className={isDarkMode ? 'hover:bg-gray-700 text-gray-300' : ''}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" /> 
                      Back to Summary
                    </Button>
                  )}
                  <DialogTitle className={`${isDarkMode ? 'text-white' : 'text-gray-800'} flex-1 text-center`}>
                    {viewMode === 'summary' ? metaSummary.title : 'Source Notes'}
                  </DialogTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowDeleteDialog(true)}
                    className="text-destructive/80 hover:text-destructive"
                    title="Delete meta-summary"
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
                <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'} flex justify-between`}>
                  <span>Created {formatDashboardDate(new Date(metaSummary.created_at))}</span>
                  <span>{metaSummary.summaries_included.length} source{metaSummary.summaries_included.length !== 1 ? 's' : ''}</span>
                </div>
              </DialogHeader>
              
              <div className="flex-1 overflow-y-auto my-4">
                {viewMode === 'summary' ? (
                  <div className={`prose max-w-none ${isDarkMode ? 'prose-invert' : ''}`}>
                    <div 
                      className="summary-content" 
                      dangerouslySetInnerHTML={formatSummary(metaSummary.content, false).__html} 
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sourceNotes.map((note) => (
                      <div key={note.id} className={`p-4 rounded-md ${isDarkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                        <h3 className={`font-medium mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                          {note.title}
                        </h3>
                        <div
                          className="summary-content text-sm"
                          dangerouslySetInnerHTML={formatSummary(note.summary || '', !!note.is_rtl).__html}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <DialogFooter className="flex justify-between">
                <div className="flex gap-2">
                  <Button
                    variant={viewMode === 'summary' ? 'default' : 'outline'}
                    onClick={() => setViewMode('summary')}
                    size="sm"
                    className={isDarkMode && viewMode !== 'summary' ? 'border-gray-700 text-gray-200' : ''}
                  >
                    Summary
                  </Button>
                  <Button
                    variant={viewMode === 'sources' ? 'default' : 'outline'}
                    onClick={() => setViewMode('sources')}
                    size="sm"
                    className={isDarkMode && viewMode !== 'sources' ? 'border-gray-700 text-gray-200' : ''}
                  >
                    Source Notes
                  </Button>
                </div>
                <Button 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className={`flex flex-col items-center justify-center py-12 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              <p>Meta-summary not found</p>
              <Button 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                className="mt-4"
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" /> Delete Meta-Summary
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-medium">{metaSummary?.title || 'this meta-summary'}</span>?
              This action cannot be undone and all content will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowDeleteDialog(false)} disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMetaSummary}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete Meta-Summary'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default MetaSummaryDialog;
