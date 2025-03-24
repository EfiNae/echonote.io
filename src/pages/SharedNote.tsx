
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { isRTL } from '@/utils/rtlDetection';
import { formatSummary } from '@/utils/summaryFormatting';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Copy } from "lucide-react";
import { toast } from "sonner";

interface SharedNote {
  id: string;
  title: string;
  summary: string;
  created_at: string;
  is_rtl: boolean;
  language: string;
}

const SharedNote = () => {
  const { token } = useParams<{ token: string }>();
  const [note, setNote] = useState<SharedNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [noteIsRTL, setNoteIsRTL] = useState(false);

  useEffect(() => {
    const fetchSharedNote = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!token) {
          throw new Error('No share token provided in URL');
        }

        console.log('Fetching shared note with token:', token);

        // First, get the note_id from the shared_notes table using the token
        const { data: sharedData, error: sharedError } = await supabase
          .from('shared_notes')
          .select('note_id')
          .eq('share_token', token)
          .maybeSingle();

        if (sharedError) {
          console.error('Error fetching shared note reference:', sharedError);
          throw new Error('This shared note link is invalid or has expired.');
        }

        if (!sharedData) {
          console.error('No shared note found for token:', token);
          throw new Error('Shared note not found.');
        }

        console.log('Found shared note reference:', sharedData);

        // Then fetch the actual note data
        const { data: noteData, error: noteError } = await supabase
          .from('notes')
          .select('id, title, summary, created_at, is_rtl, language')
          .eq('id', sharedData.note_id)
          .single();

        if (noteError) {
          console.error('Error fetching note data:', noteError);
          throw new Error('Error retrieving the shared note.');
        }

        if (!noteData) {
          console.error('No note found with id:', sharedData.note_id);
          throw new Error('The shared note no longer exists.');
        }

        console.log('Successfully retrieved note data:', noteData);
        setNote(noteData);

        // Check for RTL content
        const summaryHasRTL = isRTL(noteData.summary);
        const titleHasRTL = isRTL(noteData.title);
        const shouldBeRTL = summaryHasRTL || titleHasRTL || noteData.is_rtl;
        setNoteIsRTL(shouldBeRTL);

      } catch (err: any) {
        console.error('Error fetching shared note:', err);
        setError(err.message || 'An error occurred while fetching the shared note.');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchSharedNote();
    }
  }, [token]);

  const handleCopy = async () => {
    if (note) {
      try {
        const contentElement = document.querySelector('.shared-note-content');
        const textContent = contentElement?.textContent || '';
        await navigator.clipboard.writeText(textContent);
        toast.success('Note content copied to clipboard');
      } catch (err) {
        console.error('Failed to copy text: ', err);
        toast.error('Failed to copy. Please try again.');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading shared note...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="max-w-md w-full p-6 text-center">
          <div className="mb-4 text-red-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Note Not Available</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={() => window.close()} variant="outline" className="w-full">
            Close
          </Button>
        </Card>
      </div>
    );
  }

  if (!note) {
    return null;
  }

  // Generate formatted content
  const formattedSummary = formatSummary(note.summary, noteIsRTL);
  
  // Force lang attribute for proper language rendering
  const langAttribute = noteIsRTL ? 'he' : (note.language || 'en');

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden">
        <div className={`flex justify-between items-center p-5 border-b ${
          noteIsRTL ? 'flex-row-reverse' : 'flex-row'
        }`}>
          <h1 
            className={`font-semibold text-xl text-gray-800 ${
              noteIsRTL ? 'text-right' : 'text-left'
            }`}
            dir={noteIsRTL ? 'rtl' : 'ltr'}
          >
            {note.title}
          </h1>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm"
              className="text-gray-500 hover:text-indigo-600" 
              onClick={handleCopy}
            >
              <Copy size={18} className="mr-1" />
              Copy
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className="text-gray-500 hover:text-gray-700" 
              onClick={() => window.close()}
            >
              <X size={18} className="mr-1" />
              Close
            </Button>
          </div>
        </div>
        
        <div 
          className="p-6"
          dir={noteIsRTL ? 'rtl' : 'ltr'}
          lang={langAttribute}
        >
          <div className={`flex mb-6 ${noteIsRTL ? 'justify-end' : 'justify-start'}`}>
            <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0">
              {note.created_at && new Date(note.created_at).toLocaleDateString()}
              {noteIsRTL ? ' • HE' : note.language && ` • ${note.language.toUpperCase()}`}
            </Card>
          </div>
          
          <Card className="w-full bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
            <ScrollArea className="h-[calc(100vh-200px)] w-full" type="auto">
              <div 
                className={`p-6 ${noteIsRTL ? 'rtl-summary' : ''} shared-note-content`}
                dir={noteIsRTL ? 'rtl' : 'ltr'}
                lang={langAttribute}
                style={{
                  direction: noteIsRTL ? 'rtl' : 'ltr',
                  textAlign: noteIsRTL ? 'right' : 'left',
                  unicodeBidi: noteIsRTL ? 'plaintext' : 'normal'
                }}
                dangerouslySetInnerHTML={formattedSummary}
              />
            </ScrollArea>
          </Card>
        </div>
        
        <div className="p-4 bg-gray-50 border-t text-center text-xs text-gray-500">
          Shared via EchoNote
        </div>
      </div>
    </div>
  );
};

export default SharedNote;
