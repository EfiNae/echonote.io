
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { formatTranscript } from '@/utils/textFormatting';
import { Card } from '@/components/ui/card';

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
    <Card className="bg-white">
      <div 
        className={`p-6 ${isRTL ? 'rtl-summary' : ''}`}
        dir={isRTL ? 'rtl' : 'ltr'}
        lang={isRTL ? 'he' : 'en'}
      >
        {(showFullTranscript ? formattedTranscriptParagraphs : previewParagraphs).map((paragraph, index) => (
          <p key={index} className={`mb-4 text-gray-700 leading-relaxed last:mb-1 ${isRTL ? 'text-right' : 'text-left'}`}>
            {paragraph}
          </p>
        ))}
        
        {hasMoreContent && (
          <button
            onClick={() => setShowFullTranscript(!showFullTranscript)}
            className={`flex items-center justify-center w-full mt-2 py-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors ${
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
