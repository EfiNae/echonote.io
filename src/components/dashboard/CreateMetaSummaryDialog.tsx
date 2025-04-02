
import { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotes } from '@/hooks/useNotes';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { generateMetaSummary } from '@/services/openaiService';
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Note } from '@/types/notes';
import { getNotesByIds } from '@/services/metaSummaryIntegrationService'; 

interface CreateMetaSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateMetaSummaryDialog = ({ isOpen, onClose }: CreateMetaSummaryDialogProps) => {
  const { data: allNotes = [], isLoading: isLoadingNotes } = useNotes('all');
  const { createMetaSummary, isCreating } = useMetaSummaries();
  
  const [selectedNotes, setSelectedNotes] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [step, setStep] = useState<'select' | 'title' | 'generating' | 'review'>('select');
  const [generatedContent, setGeneratedContent] = useState('');
  
  const handleSelectNote = (noteId: string) => {
    setSelectedNotes(prev => {
      if (prev.includes(noteId)) {
        return prev.filter(id => id !== noteId);
      }
      
      if (prev.length >= 3) {
        toast({
          title: "Maximum selections reached",
          description: "You can only select up to 3 notes for a meta-summary",
          variant: "default"
        });
        return prev;
      }
      
      return [...prev, noteId];
    });
  };
  
  const handleNextStep = () => {
    if (step === 'select') {
      if (selectedNotes.length === 0) {
        toast({
          title: "No notes selected",
          description: "Please select at least one note to continue",
          variant: "destructive"
        });
        return;
      }
      setStep('title');
    } else if (step === 'title') {
      if (!title.trim()) {
        toast({
          title: "Title required",
          description: "Please provide a title for your meta-summary",
          variant: "destructive"
        });
        return;
      }
      handleGenerateMetaSummary();
    } else if (step === 'review') {
      handleSaveMetaSummary();
    }
  };
  
  const handleGenerateMetaSummary = async () => {
    setStep('generating');
    setIsGenerating(true);
    
    try {
      const notesData = await getNotesByIds(selectedNotes);
      
      if (!notesData.length) {
        throw new Error('Failed to fetch notes data');
      }
      
      const formattedNotes = notesData.map(note => ({
        id: note.id,
        title: note.title,
        content: note.content || note.summary || 'No content available'
      }));
      
      const summary = await generateMetaSummary(formattedNotes, title);
      
      if (!summary) {
        throw new Error('Failed to generate meta-summary');
      }
      
      setGeneratedContent(summary);
      setStep('review');
    } catch (error) {
      console.error('Error generating meta-summary:', error);
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : 'Failed to generate meta-summary',
        variant: "destructive"
      });
      setStep('title');
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleSaveMetaSummary = () => {
    createMetaSummary({
      title,
      content: generatedContent,
      summariesIncluded: selectedNotes
    });
    
    handleClose();
  };
  
  const handleClose = () => {
    setSelectedNotes([]);
    setTitle('');
    setStep('select');
    setGeneratedContent('');
    onClose();
  };
  
  const renderStepContent = () => {
    switch (step) {
      case 'select':
        return (
          <>
            <DialogHeader>
              <DialogTitle>Create Meta-Summary</DialogTitle>
              <DialogDescription>
                Select up to 3 notes to combine into a meta-summary
              </DialogDescription>
            </DialogHeader>
            
            {isLoadingNotes ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <ScrollArea className="h-[350px] pr-4">
                <div className="space-y-2">
                  {allNotes.map(note => (
                    <div 
                      key={note.id} 
                      className={`flex items-start space-x-3 p-3 rounded-md border ${
                        selectedNotes.includes(note.id) 
                          ? 'bg-primary/10 border-primary/30' 
                          : 'bg-background border-border'
                      }`}
                    >
                      <Checkbox 
                        id={`note-${note.id}`} 
                        checked={selectedNotes.includes(note.id)}
                        onCheckedChange={() => handleSelectNote(note.id)}
                      />
                      <div className="flex-grow min-w-0">
                        <Label 
                          htmlFor={`note-${note.id}`}
                          className="font-medium block"
                        >
                          {note.title}
                        </Label>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {note.summary || note.content || 'No content'}
                        </p>
                      </div>
                      {selectedNotes.includes(note.id) && (
                        <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                          <Check className="h-3 w-3 text-primary-foreground" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
            
            <div className="mt-4 text-sm text-muted-foreground">
              Selected {selectedNotes.length} of 3 maximum notes
            </div>
          </>
        );
      
      case 'title':
        return (
          <>
            <DialogHeader>
              <DialogTitle>Name Your Meta-Summary</DialogTitle>
              <DialogDescription>
                Provide a descriptive title for your meta-summary
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4">
              <Input
                placeholder="Meta-Summary Title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full"
              />
            </div>
          </>
        );
      
      case 'generating':
        return (
          <>
            <DialogHeader>
              <DialogTitle>Generating Meta-Summary</DialogTitle>
              <DialogDescription>
                Please wait while we generate your meta-summary...
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-center text-muted-foreground">
                Analyzing and combining your selected notes
              </p>
            </div>
          </>
        );
      
      case 'review':
        return (
          <>
            <DialogHeader>
              <DialogTitle>Review Your Meta-Summary</DialogTitle>
              <DialogDescription>
                Review the generated meta-summary before saving
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-2">
              <h3 className="font-medium text-lg">{title}</h3>
            </div>
            
            <ScrollArea className="h-[350px] border rounded-md p-4">
              <div 
                className="prose prose-sm max-w-none dark:prose-invert" 
                dangerouslySetInnerHTML={{ __html: generatedContent.replace(/\n/g, '<br />') }} 
              />
            </ScrollArea>
          </>
        );
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md md:max-w-lg">
        {renderStepContent()}
        
        <DialogFooter className="gap-2 sm:gap-0">
          {step !== 'generating' && (
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          )}
          
          {step !== 'generating' && (
            <Button 
              onClick={handleNextStep}
              disabled={
                (step === 'select' && selectedNotes.length === 0) ||
                (step === 'title' && !title.trim()) ||
                isGenerating ||
                isCreating
              }
            >
              {step === 'review' ? (
                isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Meta-Summary'
                )
              ) : (
                'Next'
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateMetaSummaryDialog;
