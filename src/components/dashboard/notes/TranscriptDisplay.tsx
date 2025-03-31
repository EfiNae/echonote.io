
import { ChevronDown, ChevronUp, Copy } from 'lucide-react';
import { useState } from 'react';
import { formatTranscript } from '@/utils/textFormatting';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface TranscriptDisplayProps {
  content: string;
  isRTL: boolean;
}

const TranscriptDisplay = ({ content, isRTL }: TranscriptDisplayProps) => {
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const { toast } = useToast();
  
  // Format the transcript into paragraphs
  const formattedTranscriptParagraphs = formatTranscript(content);
  
  // Get preview paragraphs (first 2 paragraphs or ~250 words)
  const previewParagraphs = formattedTranscriptParagraphs.slice(0, 2);
  const hasMoreContent = formattedTranscriptParagraphs.length > 2;

  const handleCopyTranscript = () => {
    if (!content) return;
    
    navigator.clipboard.writeText(content).then(() => {
      toast({
        title: "Transcript copied",
        description: "Full transcript has been copied to clipboard",
      });
    }).catch(err => {
      console.error('Failed to copy transcript: ', err);
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy transcript to clipboard",
      });
    });
  };

  return (
    <Card className="bg-background/95 shadow-md relative border border-border/50 animate-fade-in">
      <div className="absolute top-3 right-3 z-10">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopyTranscript}
          className="text-muted-foreground hover:text-foreground transition-colors rounded-full h-8 w-8 p-0"
          title="Copy full transcript"
        >
          <Copy size={16} />
        </Button>
      </div>
      
      <div 
        className={`p-5 ${isRTL ? 'rtl-summary' : ''}`}
        dir={isRTL ? 'rtl' : 'ltr'}
        lang={isRTL ? 'he' : 'en'}
      >
        <ScrollArea className="max-h-[350px] pr-4" type="auto">
          <div className="pb-2">
            {(showFullTranscript ? formattedTranscriptParagraphs : previewParagraphs).map((paragraph, index) => (
              <p key={index} className={`mb-4 text-foreground/90 leading-relaxed last:mb-1 ${isRTL ? 'text-right' : 'text-left'}`}>
                {paragraph}
              </p>
            ))}
          </div>
        </ScrollArea>
        
        {hasMoreContent && (
          <button
            onClick={() => setShowFullTranscript(!showFullTranscript)}
            className={`flex items-center justify-center w-full mt-2 py-2 text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors ${
              isRTL ? 'flex-row-reverse' : ''
            }`}
          >
            {showFullTranscript ? (
              <>
                <span>Show less</span>
                <ChevronUp size={16} className={isRTL ? 'ml-1' : 'mr-1'} />
              </>
            ) : (
              <>
                <span>Show more</span>
                <ChevronDown size={16} className={isRTL ? 'ml-1' : 'mr-1'} />
              </>
            )}
          </button>
        )}
      </div>
    </Card>
  );
};

export default TranscriptDisplay;
