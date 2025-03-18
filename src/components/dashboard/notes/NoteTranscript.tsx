
import { useRef } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatTranscriptPreview, formatFullTranscript, isRTL } from './dialog-utils';
import QuillEditor from './QuillEditor';

interface NoteTranscriptProps {
  content: string;
  isTranscriptOpen: boolean;
  isEditing: boolean;
  editedContent: string;
  contentEditableRef: React.RefObject<HTMLDivElement>;
  onTranscriptOpenChange: (open: boolean) => void;
  onContentChange: () => void;
}

const NoteTranscript = ({
  content,
  isTranscriptOpen,
  isEditing,
  editedContent,
  contentEditableRef,
  onTranscriptOpenChange,
  onContentChange
}: NoteTranscriptProps) => {
  const isRtlContent = isRTL(content);
  
  // Process content to ensure it's in proper HTML format for Quill
  const processedContent = content.replace(/####/g, '<h3>').replace(/##/g, '<h2>').replace(/•/g, '<li>');
  
  // Handle content change from Quill editor
  const handleContentChange = (value: string) => {
    if (contentEditableRef?.current) {
      contentEditableRef.current.innerHTML = value;
    }
    onContentChange();
  };

  return (
    <Collapsible 
      open={isTranscriptOpen || isEditing} 
      onOpenChange={isEditing ? undefined : onTranscriptOpenChange}
      className="border border-gray-100 rounded-lg p-4 mt-6"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">Full Transcript</h4>
        {!isEditing && (
          <CollapsibleTrigger asChild>
            <button className="flex items-center text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
              {isTranscriptOpen ? (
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
        )}
      </div>
      
      <div className="mt-2 pb-2 text-gray-700" 
           dir={isRtlContent ? 'rtl' : 'ltr'}
           style={{ textAlign: isRtlContent ? 'right' : 'left' }}>
        {!isTranscriptOpen && !isEditing && (
          <p className="line-clamp-3">{formatTranscriptPreview(content)}</p>
        )}
      </div>
      
      <CollapsibleContent forceMount={isEditing ? true : undefined}>
        {/* Hidden div to store the HTML content for the parent component */}
        {isEditing ? (
          <div 
            ref={contentEditableRef}
            className="hidden"
          />
        ) : null}
        
        <div className="mt-4">
          <QuillEditor
            value={isEditing ? (editedContent || content) : content}
            onChange={handleContentChange}
            readOnly={!isEditing}
            isRTL={isRtlContent}
            minHeight="200px"
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

export default NoteTranscript;
