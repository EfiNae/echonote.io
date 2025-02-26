
import { Note } from '@/types/notes';
import { X, Edit, Trash2 } from 'lucide-react';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  // Function to format the summary with markdown-style formatting and RTL support
  const formatSummary = (summary: string) => {
    // Function to detect if text is Hebrew (or RTL)
    const isRTL = (text: string) => {
      const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
      return rtlRegex.test(text);
    };

    const formattedSummary = summary
      .split('\n')
      .map((line) => {
        // Determine text direction
        const dir = isRTL(line) ? 'rtl' : 'ltr';
        
        // Format headers
        if (line.match(/^#+\s/)) {
          return `<h3 class="text-lg font-semibold mt-4 mb-2 text-gray-900" dir="${dir}">${line.replace(/^#+\s/, '')}</h3>`;
        }
        
        // Format bullet points with enhanced styling
        if (line.match(/^[-*]\s/)) {
          const bulletContent = line.replace(/^[-*]\s/, '');
          // Bold any text between ** or __ markers
          const formattedContent = bulletContent.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
          return `<li class="ml-4 mb-1 text-gray-700" dir="${dir}">${formattedContent}</li>`;
        }
        
        // Format numbered lists with enhanced styling
        if (line.match(/^\d+\.\s/)) {
          // Bold any text between ** or __ markers
          const formattedContent = line.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
          return `<li class="ml-4 mb-1 text-gray-700" dir="${dir}">${formattedContent}</li>`;
        }
        
        // Regular paragraphs with RTL support and bold formatting
        if (line) {
          // Bold any text between ** or __ markers
          const formattedContent = line.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
          return `<p class="mb-2 text-gray-700" dir="${dir}">${formattedContent}</p>`;
        }
        
        return '';
      })
      .join('');

    return { __html: formattedSummary };
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex justify-between items-center p-5 border-b">
          <div className="flex items-center">
            <h3 className="font-semibold text-xl text-gray-800">
              {note.title}
            </h3>
          </div>
          <div className="flex items-center space-x-2">
            <button className="p-2 text-gray-500 hover:text-indigo-600 transition-colors rounded-lg hover:bg-gray-100">
              <Edit size={18} />
            </button>
            <button 
              className="p-2 text-gray-500 hover:text-amber-500 transition-colors rounded-lg hover:bg-gray-100"
              onClick={() => onPin(note.id, note.pinned)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button 
              className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
              onClick={() => onDelete(note.id)}
            >
              <Trash2 size={18} />
            </button>
            <button 
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100 ml-2"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className="flex mb-4">
            <div className="text-xs text-gray-500">
              {note.created_at && new Date(note.created_at).toLocaleDateString()}
            </div>
          </div>
          
          <div className="bg-gray-50 p-6 rounded-lg mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
            <div 
              className="prose max-w-none text-gray-600"
              dangerouslySetInnerHTML={formatSummary(note.summary)}
            />
          </div>
          
          <div className="prose max-w-none mt-6">
            <h4 className="text-sm font-medium text-gray-700 mb-4">Full Transcript</h4>
            <p className="text-gray-700 whitespace-pre-wrap" dir={isRTL(note.content) ? 'rtl' : 'ltr'}>
              {note.content}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
