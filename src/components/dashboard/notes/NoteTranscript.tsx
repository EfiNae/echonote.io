
import React, { useState } from 'react';
import { Edit, ChevronDown, ChevronUp } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import QuillEditor from './QuillEditor';

interface NoteTranscriptProps {
  content: string;
  isRTL: boolean;
  onSave: (content: string) => Promise<void>;
}

const NoteTranscript: React.FC<NoteTranscriptProps> = ({ content, isRTL, onSave }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Function to format the transcript for preview
  const formatTranscriptPreview = (transcript: string) => {
    // Get first 150 characters or first paragraph, whichever is shorter
    const firstParagraphEnd = transcript.indexOf('\n\n');
    const previewLength = firstParagraphEnd > 0 && firstParagraphEnd < 150 
      ? firstParagraphEnd 
      : Math.min(150, transcript.length);
    
    const preview = transcript.substring(0, previewLength).trim();
    return preview + (transcript.length > previewLength ? '...' : '');
  };

  // Process the content to ensure HTML format
  const processContent = (content: string) => {
    // If the content doesn't look like HTML, convert it to HTML format
    if (!content.includes('<') || !content.includes('>')) {
      const paragraphs = content.split(/\n\s*\n/); // Split by empty lines
      
      const formattedParagraphs = paragraphs.map(paragraph => {
        if (paragraph.trim()) {
          return `<p>${paragraph.trim()}</p>`;
        }
        return '';
      }).join('');
      
      return formattedParagraphs;
    }
    
    return content;
  };

  const processedContent = processContent(content);
  const previewText = formatTranscriptPreview(content);

  const handleSave = async (newContent: string) => {
    setIsSaving(true);
    try {
      await onSave(newContent);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving transcript:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Collapsible 
      open={isOpen} 
      onOpenChange={setIsOpen}
      className="border border-gray-100 rounded-lg p-4 mt-6 relative"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">Full Transcript</h4>
        <div className="flex items-center space-x-3">
          {!isEditing && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(true);
                setIsEditing(true);
              }}
              className="text-gray-500 hover:text-indigo-600 transition-colors"
              aria-label="Edit transcript"
            >
              <Edit size={16} />
            </button>
          )}
          <CollapsibleTrigger asChild>
            <button className="flex items-center text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
              {isOpen ? (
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
          </CollapsibleTrigger>
        </div>
      </div>
      
      {!isOpen && !isEditing && (
        <div className={`mt-2 pb-2 text-gray-700 whitespace-pre-wrap ${
          isRTL ? 'text-right' : 'text-left'
        }`} dir={isRTL ? 'rtl' : 'ltr'}>
          <p className="line-clamp-3">{previewText}</p>
        </div>
      )}
      
      <CollapsibleContent>
        {isEditing ? (
          <div className="mt-4">
            <QuillEditor
              content={processedContent}
              isEditing={true}
              isRTL={isRTL}
              onSave={handleSave}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        ) : (
          <div className="mt-4">
            <QuillEditor
              content={processedContent}
              isEditing={false}
              isRTL={isRTL}
              onSave={handleSave}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        )}
      </CollapsibleContent>
      
      {isSaving && (
        <div className="absolute inset-0 bg-white/70 flex items-center justify-center rounded-lg">
          <div className="text-sm text-gray-600">Saving changes...</div>
        </div>
      )}
    </Collapsible>
  );
};

export default NoteTranscript;
