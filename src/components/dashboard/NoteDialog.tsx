import { Note } from '@/types/notes';
import { X, Edit, Trash2, Maximize2, Minimize2, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useEffect } from 'react';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

// Function to detect if text is Hebrew (or RTL)
const isRTL = (text: string) => {
  // Fixed regex with proper character ranges and no octal escapes
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

// Function to format transcript into paragraphs
const formatTranscript = (text: string) => {
  // Split by sentences, add periods if missing
  const sentences = text.split(/(?<=[.!?])\s+/);
  
  // Group sentences into paragraphs (roughly 3-5 sentences per paragraph)
  const paragraphs = [];
  let currentParagraph = '';
  
  sentences.forEach((sentence, index) => {
    // Add period if sentence doesn't end with punctuation
    const cleanedSentence = sentence.trim();
    const formattedSentence = /[.!?]$/.test(cleanedSentence) ? cleanedSentence : `${cleanedSentence}.`;
    
    currentParagraph += formattedSentence + ' ';
    
    // Start a new paragraph after every ~3-5 sentences or on speaker change
    if ((index + 1) % 4 === 0 || /^[A-Z][A-Z\s]+:/.test(sentences[index + 1] || '')) {
      paragraphs.push(currentParagraph.trim());
      currentParagraph = '';
    }
  });
  
  // Add the last paragraph if not empty
  if (currentParagraph.trim()) {
    paragraphs.push(currentParagraph.trim());
  }
  
  return paragraphs;
};

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState('90vh');
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const noteIsRTL = note.is_rtl || isRTL(note.title);
  
  // Format the transcript into paragraphs
  const formattedTranscriptParagraphs = formatTranscript(note.content);
  
  // Get preview paragraphs (first 2 paragraphs or ~250 words)
  const previewParagraphs = formattedTranscriptParagraphs.slice(0, 2);
  const hasMoreContent = formattedTranscriptParagraphs.length > 2;

  useEffect(() => {
    if (isExpanded) {
      setContentHeight('100vh');
      document.body.style.overflow = 'hidden';
    } else {
      setContentHeight('90vh');
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isExpanded]);

  // Function to format the summary with consistent professional styling
  const formatSummary = (summary: string) => {
    // Extract sections (headers and their content)
    const sections = [];
    let currentSection = { title: '', items: [] };
    let inList = false;

    summary.split('\n').forEach(line => {
      // Trim the line to handle spaces
      const trimmedLine = line.trim();
      
      // Skip empty lines
      if (!trimmedLine) return;
      
      // Detect headers (lines that don't start with bullet points or numbers)
      if (!trimmedLine.match(/^[-•*]\s|^\d+\.\s/) && 
          !trimmedLine.match(/^[#]+\s/) && 
          trimmedLine.length > 3 && 
          !inList) {
        
        // If we already have content in the current section, push it and start a new one
        if (currentSection.items.length > 0 || currentSection.title) {
          sections.push({...currentSection});
        }
        
        currentSection = {
          title: trimmedLine.replace(/[:：]$/, ''), // Remove trailing colon
          items: []
        };
        inList = false;
      }
      // Process bullet points or numbered items
      else if (trimmedLine.match(/^[-•*]\s|^\d+\.\s/) || inList) {
        inList = true;
        // Clean up the bullet point format 
        const cleanedItem = trimmedLine
          .replace(/^[-•*]\s+/, '') // Remove bullet character and space
          .replace(/^\d+\.\s+/, ''); // Remove number and period and space
        
        if (cleanedItem) {
          currentSection.items.push(cleanedItem);
        }
      }
      // If no header yet, we'll use this line as an item without a header
      else if (!currentSection.title && trimmedLine) {
        currentSection.items.push(trimmedLine);
      }
    });
    
    // Add the last section if it has content
    if (currentSection.items.length > 0 || currentSection.title) {
      sections.push(currentSection);
    }
    
    // Generate HTML with consistent formatting and RTL support
    let htmlContent = '';
    
    sections.forEach(section => {
      const sectionDir = isRTL(section.title) ? 'rtl' : 'ltr';
      const textAlign = isRTL(section.title) ? 'text-right' : 'text-left';
      
      // Add section title if it exists
      if (section.title) {
        htmlContent += `<h3 class="text-lg font-semibold mt-6 mb-3 text-gray-900 ${textAlign}" dir="${sectionDir}">${section.title}</h3>`;
      }
      
      // Add bullet points
      if (section.items.length > 0) {
        htmlContent += `<ul class="space-y-2 mb-4">`;
        
        section.items.forEach(item => {
          const itemDir = isRTL(item) ? 'rtl' : 'ltr';
          const itemAlign = isRTL(item) ? 'text-right' : 'text-left';
          
          // Process bold text within items
          const formattedItem = item.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
          
          htmlContent += `<li class="flex ${itemAlign}" dir="${itemDir}">
            <span class="text-indigo-600 mt-1 mr-2 rtl:ml-2 rtl:mr-0">•</span>
            <span class="text-gray-700">${formattedItem}</span>
          </li>`;
        });
        
        htmlContent += `</ul>`;
      }
    });
    
    return { __html: htmlContent };
  };

  return (
    <div 
      className={`fixed inset-0 bg-black/40 flex items-center justify-center z-50 backdrop-blur-sm transition-all duration-300 ${
        isExpanded ? 'p-0' : 'p-4'
      }`}
    >
      <div 
        className={`bg-white rounded-xl shadow-2xl w-full flex flex-col overflow-hidden transition-all duration-300 ${
          isExpanded 
            ? 'max-w-full h-screen rounded-none' 
            : 'max-w-4xl max-h-[90vh]'
        }`}
      >
        <div className={`flex justify-between items-center p-5 border-b bg-white sticky top-0 z-10 ${
          noteIsRTL ? 'flex-row-reverse' : 'flex-row'
        }`}>
          <div className="flex items-center">
            <h3 className={`font-semibold text-xl text-gray-800 ${
              noteIsRTL ? 'text-right' : 'text-left'
            }`} dir={noteIsRTL ? 'rtl' : 'ltr'}>
              {note.title}
            </h3>
          </div>
          <div className={`flex items-center space-x-2 ${
            noteIsRTL ? 'flex-row-reverse space-x-reverse' : ''
          }`}>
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
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100"
            >
              {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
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
          <div className={`flex mb-4 ${noteIsRTL ? 'justify-end' : 'justify-start'}`}>
            <div className="text-xs text-gray-500">
              {note.created_at && new Date(note.created_at).toLocaleDateString()}
              {note.language && ` • ${note.language.toUpperCase()}`}
            </div>
          </div>
          
          <div className={`bg-gray-50 p-6 rounded-lg mb-6 ${
            noteIsRTL ? 'text-right' : 'text-left'
          }`}>
            <h4 className="text-sm font-medium text-gray-700 mb-4">AI Summary</h4>
            <div 
              className="prose max-w-none text-gray-600"
              dangerouslySetInnerHTML={formatSummary(note.summary)}
            />
          </div>
          
          <div className={`mt-6 ${
            noteIsRTL ? 'text-right' : 'text-left'
          }`}>
            <h4 className="text-sm font-medium text-gray-700 mb-4">Full Transcript</h4>
            
            {/* Transcript preview */}
            <div 
              className={`bg-white border border-gray-100 rounded-lg p-4 ${
                noteIsRTL ? 'text-right' : 'text-left'
              }`}
              dir={noteIsRTL ? 'rtl' : 'ltr'}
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
