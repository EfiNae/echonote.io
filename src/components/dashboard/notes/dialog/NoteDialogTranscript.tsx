
import React from 'react';
import TranscriptDisplay from '../TranscriptDisplay';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface NoteDialogTranscriptProps {
  content: string;
  isRTL: boolean;
  showTranscript: boolean;
  setShowTranscript: (show: boolean) => void;
}

const NoteDialogTranscript = ({
  content,
  isRTL,
  showTranscript,
  setShowTranscript
}: NoteDialogTranscriptProps) => {
  if (!content) return null;
  
  return (
    <div className="border-t border-border/40 p-4 mt-auto bg-gradient-to-b from-transparent to-background/80">
      <Collapsible 
        open={showTranscript} 
        onOpenChange={setShowTranscript}
        className="w-full"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-foreground/80">Full Transcript</h3>
          <CollapsibleTrigger className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1 px-2 py-1 rounded-md">
            {showTranscript ? (
              <>
                <span>Hide Transcript</span>
                <ChevronUp size={14} />
              </>
            ) : (
              <>
                <span>Show Transcript</span>
                <ChevronDown size={14} />
              </>
            )}
          </CollapsibleTrigger>
        </div>
        
        <CollapsibleContent className="mt-3 transition-all data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up">
          <TranscriptDisplay 
            content={content} 
            isRTL={isRTL} 
          />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default NoteDialogTranscript;
