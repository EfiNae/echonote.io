
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { formatTranscript } from '@/utils/textFormatting';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface TranscriptDisplayProps {
  content: string;
  isRTL: boolean;
}

const TranscriptDisplay = ({ content, isRTL }: TranscriptDisplayProps) => {
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  
  // Format the transcript into paragraphs
  const formattedTranscriptParagraphs = formatTranscript(content);
  
  // Get preview paragraphs (first 2 paragraphs or ~250 words)
  const previewParagraphs = formattedTranscriptParagraphs.slice(0, 2);
  const hasMoreContent = formattedTranscriptParagraphs.length > 2;

  return (
    <Card className="overflow-hidden">
      <ScrollArea className="h-auto max-h-[400px]" type="auto">
        <div 
          className={`bg-white p-6 ${
            isRTL ? 'text-right' : 'text-left'
          }`}
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          {(showFullTranscript ? formattedTranscriptParagraphs : previewParagraphs).map((paragraph, index) => (
            <p key={index} className="mb-4 text-gray-700 leading-relaxed last:mb-1">
              {paragraph}
            </p>
          ))}
          
          {hasMoreContent && (
            <button
              onClick={() => setShowFullTranscript(!showFullTranscript)}
              className="flex items-center justify-center w-full mt-2 py-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              {showFullTranscript ? (
                <>
                  <span>Show less</span>
                  <ChevronUp size={16} className="ml-1" />
                </>
              ) : (
                <>
                  <span>Show more</span>
                  <ChevronDown size={16} className="ml-1" />
                </>
              )}
            </button>
          )}
        </div>
      </ScrollArea>
    </Card>
  );
};

export default TranscriptDisplay;
