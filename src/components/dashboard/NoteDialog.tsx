
import { Note } from '@/types/notes';
import { X, Maximize2, Minimize2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/components/ui/use-toast";
import NoteSummary from './notes/NoteSummary';
import NoteTranscript from './notes/NoteTranscript';

interface NoteDialogProps {
  note: Note;
  onClose: () => void;
  onPin: (noteId: string, pinned: boolean) => void;
  onDelete: (noteId: string) => void;
}

// Function to detect if text is Hebrew (or RTL)
const isRTL = (text: string) => {
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

const NoteDialog = ({ note, onClose, onPin, onDelete }: NoteDialogProps) => {
  const { toast } = useToast();
  const [isExpanded, setIsExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState('90vh');
  const [currentNote, setCurrentNote] = useState<Note>(note);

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

  const handleSaveSummary = async (newContent: string) => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ summary: newContent })
        .eq('id', currentNote.id);

      if (error) throw error;

      setCurrentNote({
        ...currentNote,
        summary: newContent
      });

      toast({
        title: "Summary updated",
        description: "Your note summary has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating summary",
        description: error.message,
      });
      throw error;
    }
  };

  const handleSaveTranscript = async (newContent: string) => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ content: newContent })
        .eq('id', currentNote.id);

      if (error) throw error;

      setCurrentNote({
        ...currentNote,
        content: newContent
      });

      toast({
        title: "Transcript updated",
        description: "Your note transcript has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating transcript",
        description: error.message,
      });
      throw error;
    }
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
          isRTL(currentNote.title) ? 'flex-row-reverse' : 'flex-row'
        }`}>
          <div className="flex items-center">
            <h3 className={`font-semibold text-xl text-gray-800 ${
              isRTL(currentNote.title) ? 'text-right' : 'text-left'
            }`} dir={isRTL(currentNote.title) ? 'rtl' : 'ltr'}>
              {currentNote.title}
            </h3>
          </div>
          <div className={`flex items-center space-x-2 ${
            isRTL(currentNote.title) ? 'flex-row-reverse space-x-reverse' : ''
          }`}>
            <button 
              className="p-2 text-gray-500 hover:text-amber-500 transition-colors rounded-lg hover:bg-gray-100"
              onClick={() => onPin(currentNote.id, currentNote.pinned)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button 
              className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
              onClick={() => onDelete(currentNote.id)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 6H5H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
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
          <div className={`flex mb-4 ${isRTL(currentNote.title) ? 'justify-end' : 'justify-start'}`}>
            <div className="text-xs text-gray-500">
              {currentNote.created_at && new Date(currentNote.created_at).toLocaleDateString()}
            </div>
          </div>
          
          <NoteSummary 
            summary={currentNote.summary}
            isRTL={isRTL(currentNote.summary)}
            onSave={handleSaveSummary}
          />
          
          <NoteTranscript
            content={currentNote.content}
            isRTL={isRTL(currentNote.content)}
            onSave={handleSaveTranscript}
          />
        </div>
      </div>
    </div>
  );
};

export default NoteDialog;
