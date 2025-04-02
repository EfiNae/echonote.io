
import { useState } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MetaSummary } from '@/types/meta-summary';
import { Layers, Trash2, ExternalLink } from 'lucide-react';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { format } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface MetaSummaryCardProps {
  metaSummary: MetaSummary;
}

export const MetaSummaryCard = ({ metaSummary }: MetaSummaryCardProps) => {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const { deleteMetaSummary, isDeleting } = useMetaSummaries();
  
  const handleDelete = () => {
    deleteMetaSummary(metaSummary.id);
  };
  
  const formattedDate = format(new Date(metaSummary.created_at), 'MMM d, yyyy');
  const summaryExcerpt = metaSummary.content.slice(0, 100) + (metaSummary.content.length > 100 ? '...' : '');
  
  return (
    <>
      <Card className="flex flex-col h-full border hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              <CardTitle className="text-base line-clamp-1" title={metaSummary.title}>
                {metaSummary.title}
              </CardTitle>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {formattedDate} • {metaSummary.summaries_included.length} source{metaSummary.summaries_included.length !== 1 ? 's' : ''}
          </div>
        </CardHeader>
        
        <CardContent className="py-2 flex-grow">
          <p className="text-sm text-muted-foreground line-clamp-3">
            {summaryExcerpt}
          </p>
        </CardContent>
        
        <CardFooter className="flex justify-between pt-2">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setIsDetailsOpen(true)}
            className="text-xs px-2"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1" />
            View
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-xs px-2 text-destructive hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Meta-Summary</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{metaSummary.title}"? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleDelete} 
                  disabled={isDeleting}
                  className="bg-destructive hover:bg-destructive/90"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
      
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              {metaSummary.title}
            </DialogTitle>
            <DialogDescription>
              Created on {formattedDate} • {metaSummary.summaries_included.length} source note{metaSummary.summaries_included.length !== 1 ? 's' : ''}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-grow">
            <div 
              className="p-4 prose prose-sm max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: metaSummary.content.replace(/\n/g, '<br />') }}
            />
          </ScrollArea>
          
          <div className="flex justify-end pt-2">
            <Button onClick={() => setIsDetailsOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
