
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import { useMetaSummary } from '@/hooks/useMetaSummaries';
import { Loader2, FileText, Copy, ListTree } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

interface MetaSummaryDialogProps {
  metaSummaryId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MetaSummaryDialog: React.FC<MetaSummaryDialogProps> = ({
  metaSummaryId,
  open,
  onOpenChange,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { toast } = useToast();
  
  const { data: metaSummary, isLoading, error } = useMetaSummary(metaSummaryId);

  const handleCopyContent = () => {
    if (metaSummary?.content) {
      navigator.clipboard.writeText(metaSummary.content);
      toast({
        title: 'Copied to clipboard',
        description: 'Meta-summary content copied to clipboard',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className={`max-w-2xl max-h-[80vh] overflow-hidden flex flex-col ${
          isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'
        }`}
      >
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          </div>
        ) : error ? (
          <div className="p-4 text-red-500">
            Error loading meta-summary
          </div>
        ) : metaSummary ? (
          <>
            <DialogHeader>
              <DialogTitle className={isDarkMode ? 'text-gray-100' : ''}>
                {metaSummary.title}
              </DialogTitle>
              <DialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-500'}>
                <div className="flex items-center gap-2 mt-1">
                  <span>Created on {format(new Date(metaSummary.created_at), 'MMM d, yyyy')}</span>
                  <Badge variant="outline" className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 border-indigo-100 dark:border-indigo-800">
                    <ListTree className="h-3 w-3 mr-1" />
                    {metaSummary.summaries_included.length} notes combined
                  </Badge>
                </div>
              </DialogDescription>
            </DialogHeader>
            
            <Separator className={isDarkMode ? 'bg-gray-700' : ''} />
            
            <div className="flex-1 overflow-y-auto my-4 pr-2">
              <div className={`prose max-w-none ${
                isDarkMode ? 'prose-invert text-gray-200' : 'text-gray-800'
              }`}>
                {metaSummary.content.split('\n').map((paragraph, index) => {
                  // Check if the paragraph is a heading
                  if (paragraph.startsWith('# ')) {
                    return <h1 key={index} className={`text-xl font-bold mt-4 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{paragraph.slice(2)}</h1>;
                  }
                  if (paragraph.startsWith('## ')) {
                    return <h2 key={index} className={`text-lg font-bold mt-3 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{paragraph.slice(3)}</h2>;
                  }
                  if (paragraph.startsWith('### ')) {
                    return <h3 key={index} className={`text-md font-bold mt-2 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{paragraph.slice(4)}</h3>;
                  }
                  
                  // Check if the paragraph is a list item
                  if (paragraph.startsWith('- ') || paragraph.startsWith('• ')) {
                    return (
                      <div key={index} className="flex">
                        <span className="mr-2">{paragraph.startsWith('- ') ? '-' : '•'}</span>
                        <span>{paragraph.slice(2)}</span>
                      </div>
                    );
                  }
                  
                  // Regular paragraph
                  return paragraph ? (
                    <p key={index} className="mt-2">{paragraph}</p>
                  ) : (
                    <br key={index} />
                  );
                })}
              </div>
            </div>
            
            <Separator className={isDarkMode ? 'bg-gray-700' : ''} />
            
            <DialogFooter className="flex justify-between mt-4">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleCopyContent}
                  className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </Button>
              </div>
              <Button
                onClick={() => onOpenChange(false)}
                className={isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : ''}
              >
                Close
              </Button>
            </DialogFooter>
          </>
        ) : (
          <div className="p-4 text-center">
            No meta-summary found
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default MetaSummaryDialog;
