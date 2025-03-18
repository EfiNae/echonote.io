
import { useRef } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatTranscriptPreview, formatFullTranscript, isRTL } from './dialog-utils';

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
  const formattedFullTranscript = formatFullTranscript(content);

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
      
      <div className="mt-2 pb-2 text-gray-700 whitespace-pre-wrap" 
           dir={isRtlContent ? 'rtl' : 'ltr'}
           style={{ textAlign: isRtlContent ? 'right' : 'left' }}>
        {!isTranscriptOpen && !isEditing && (
          <p className="line-clamp-3">{formatTranscriptPreview(content)}</p>
        )}
      </div>
      
      <CollapsibleContent forceMount={isEditing ? true : undefined}>
        {isEditing ? (
          <div 
            ref={contentEditableRef}
            contentEditable={true}
            suppressContentEditableWarning={true}
            className="mt-4 prose max-w-none text-gray-700 wysiwyg-editor"
            dir={isRtlContent ? 'rtl' : 'ltr'}
            dangerouslySetInnerHTML={{ __html: editedContent || formattedFullTranscript }}
            onInput={onContentChange}
            onBlur={onContentChange}
            onKeyUp={onContentChange}
            style={{ 
              outline: 'none',
              textAlign: isRtlContent ? 'right' : 'left',
              minHeight: '200px',
            }}
          />
        ) : (
          <div 
            className="mt-4 prose max-w-none text-gray-700 wysiwyg-content"
            dir={isRtlContent ? 'rtl' : 'ltr'}
            dangerouslySetInnerHTML={{ __html: formattedFullTranscript }}
            style={{ 
              textAlign: isRtlContent ? 'right' : 'left',
            }}
          />
        )}
      </CollapsibleContent>
    </Collapsible>
  );
};

export default NoteTranscript;
