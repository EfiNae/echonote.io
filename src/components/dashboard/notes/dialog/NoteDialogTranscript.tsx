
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
    <div className="border-t border-gray-200 p-4 mt-auto">
      <Collapsible 
        open={showTranscript} 
        onOpenChange={setShowTranscript}
        className="w-full"
      >
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-gray-700">Full Transcript</h3>
          <CollapsibleTrigger className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors flex items-center">
            {showTranscript ? (
              <>
                <span>Hide Transcript</span>
                <ChevronUp size={14} className="ml-1" />
              </>
            ) : (
              <>
                <span>Show Transcript</span>
                <ChevronDown size={14} className="ml-1" />
              </>
            )}
          </CollapsibleTrigger>
        </div>
        
        <CollapsibleContent className="mt-2">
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
