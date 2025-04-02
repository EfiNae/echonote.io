
import React from 'react';
import { MetaSummary } from '@/types/meta-summary';
import { FileText, Trash2, Calendar, FileStack } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTheme } from '@/contexts/ThemeContext';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';

interface MetaSummariesListProps {
  metaSummaries: MetaSummary[];
  isLoading: boolean;
  onMetaSummaryClick: (metaSummaryId: string) => void;
  onDelete: (metaSummaryId: string) => void;
  isDeleting: boolean;
}

export const MetaSummariesList: React.FC<MetaSummariesListProps> = ({
  metaSummaries,
  isLoading,
  onMetaSummaryClick,
  onDelete,
  isDeleting
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { toast } = useToast();
  
  const [metaSummaryToDelete, setMetaSummaryToDelete] = React.useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (metaSummaries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-center">
        <FileStack className={`h-12 w-12 mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
        <p className={`text-lg font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          No meta-summaries yet
        </p>
        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Create your first meta-summary to organize related notes
        </p>
      </div>
    );
  }

  const handleDelete = async (id: string) => {
    try {
      await onDelete(id);
      setMetaSummaryToDelete(null);
    } catch (error) {
      console.error('Error deleting meta-summary:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete meta-summary',
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {metaSummaries.map((metaSummary) => (
          <Card 
            key={metaSummary.id}
            className={`
              cursor-pointer group overflow-hidden
              ${isDarkMode ? 'bg-gray-800 border-gray-700 hover:border-indigo-800' : 'bg-white hover:border-indigo-200'}
            `}
          >
            <CardHeader 
              className="pb-2 pt-4 px-4 flex flex-row justify-between items-start"
              onClick={() => onMetaSummaryClick(metaSummary.id)}
            >
              <CardTitle className={`text-base font-medium truncate mr-2 ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                {metaSummary.title}
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                className={`h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity ${isDarkMode ? 'hover:bg-gray-700 text-gray-400 hover:text-gray-100' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-900'}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setMetaSummaryToDelete(metaSummary.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
                <span className="sr-only">Delete</span>
              </Button>
            </CardHeader>
            <CardContent 
              className="px-4 pt-0 pb-4"
              onClick={() => onMetaSummaryClick(metaSummary.id)}
            >
              <div className="flex items-center mb-2 text-xs text-gray-500 dark:text-gray-400">
                <Calendar className="h-3 w-3 mr-1" />
                <span>{format(new Date(metaSummary.created_at), 'MMM d, yyyy')}</span>
              </div>
              
              <div className="flex items-center mb-2">
                <Badge variant="outline" className="text-xs px-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 border-indigo-100 dark:border-indigo-800">
                  <FileStack className="h-3 w-3 mr-1" />
                  {metaSummary.summaries_included.length} notes
                </Badge>
              </div>
              
              <p className={`line-clamp-3 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                {metaSummary.content}
              </p>
              
              <div className="flex pt-2 mt-2">
                <div className={`text-xs ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'} hover:underline flex items-center`}>
                  <FileText className="h-3 w-3 mr-1" />
                  View Details
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!metaSummaryToDelete} onOpenChange={(open) => !open && setMetaSummaryToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Meta-Summary?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this meta-summary.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (metaSummaryToDelete) {
                  handleDelete(metaSummaryToDelete);
                }
              }}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default MetaSummariesList;
