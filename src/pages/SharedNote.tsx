
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { isRTL } from '@/utils/textFormatting';
import { Card } from '@/components/ui/card';
import SummaryDisplay from '@/components/dashboard/notes/SummaryDisplay';
import { PlayCircle, ArrowLeft } from 'lucide-react';
import { useAudioPlayer } from '@/hooks/audio/useAudioPlayer';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const SharedNote = () => {
  const { token } = useParams<{ token: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [noteIsRTL, setNoteIsRTL] = useState(false);
  const { playAudio } = useAudioPlayer();
  const { toast } = useToast();

  useEffect(() => {
    const fetchSharedNote = async () => {
      try {
        if (!token) {
          console.log("No token provided in URL");
          setError('Invalid share link');
          setLoading(false);
          return;
        }

        console.log("Fetching shared note with token:", token);
        
        // First, get the note_id from shared_notes using the token
        const { data: sharedData, error: sharedError } = await supabase
          .from('shared_notes')
          .select('note_id, expires_at')
          .eq('share_token', token)
          .maybeSingle();

        console.log("Shared data response:", sharedData, "Error:", sharedError);

        if (sharedError) {
          console.error('Error fetching shared note:', sharedError);
          toast({
            title: "Error accessing shared note",
            description: "There was a problem retrieving this shared note.",
            variant: "destructive"
          });
          setError('This shared link is invalid or has expired');
          setLoading(false);
          return;
        }

        if (!sharedData || !sharedData.note_id) {
          console.log("No shared note found with this token");
          setError('This shared link is invalid or has expired');
          setLoading(false);
          return;
        }

        // Check if share link has expired
        if (sharedData.expires_at && new Date(sharedData.expires_at) < new Date()) {
          console.log("Share link has expired:", sharedData.expires_at);
          setError('This shared link has expired');
          setLoading(false);
          return;
        }

        console.log("Found shared note with note_id:", sharedData.note_id);

        // Then, get the actual note data
        const { data: noteData, error: noteError } = await supabase
          .from('notes')
          .select('*')
          .eq('id', sharedData.note_id)
          .maybeSingle(); 

        console.log("Note data response:", noteData, "Error:", noteError);

        if (noteError) {
          console.error('Error fetching note data:', noteError);
          toast({
            title: "Error loading shared note",
            description: "There was an issue retrieving the shared note data.",
            variant: "destructive"
          });
          setError('Could not load the shared note');
          setLoading(false);
          return;
        }

        if (!noteData) {
          console.log("Note not found with ID:", sharedData.note_id);
          setError('The shared note could not be found');
          setLoading(false);
          return;
        }

        console.log("Successfully loaded note:", noteData.title);
        setNote(noteData as Note);
        
        // Check if note has RTL content
        const summaryHasRTL = isRTL(noteData.summary || '');
        const titleHasRTL = isRTL(noteData.title || '');
        const shouldBeRTL = summaryHasRTL || titleHasRTL || noteData.is_rtl;
        setNoteIsRTL(shouldBeRTL);
        
        setLoading(false);
      } catch (err) {
        console.error('Unexpected error:', err);
        toast({
          title: "Error occurred",
          description: "An unexpected error occurred while loading the shared note.",
          variant: "destructive"
        });
        setError('An unexpected error occurred');
        setLoading(false);
      }
    };

    fetchSharedNote();
  }, [token, toast]);

  const handlePlayAudio = async () => {
    if (note?.audio_url) {
      try {
        await playAudio(note.audio_url);
      } catch (err) {
        console.error('Error playing audio:', err);
        toast({
          title: "Audio playback error",
          description: "Could not play the audio recording.",
          variant: "destructive"
        });
      }
    }
  };

  // Force lang attribute for proper language rendering
  const langAttribute = noteIsRTL ? 'he' : (note?.language || 'en');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading shared note...</p>
        </div>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Shared Note Not Found</h2>
          <p className="text-gray-600 mb-6">{error || 'The shared note could not be loaded.'}</p>
          <Link to="/">
            <Button>
              <ArrowLeft className="mr-2" size={16} />
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8"
      dir={noteIsRTL ? 'rtl' : 'ltr'}
      lang={langAttribute}
    >
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <Link to="/" className={`inline-flex items-center text-indigo-600 hover:text-indigo-800 transition-colors ${noteIsRTL ? 'flex-row-reverse' : ''}`}>
              <ArrowLeft size={16} className={noteIsRTL ? 'ml-2' : 'mr-2'} />
              <span>Return to Dashboard</span>
            </Link>
          </div>
          
          <h1 
            className={`text-2xl font-bold text-gray-800 mb-6 ${noteIsRTL ? 'text-right' : 'text-left'}`}
            style={noteIsRTL ? { direction: 'rtl', textAlign: 'right' } : {}}
          >
            {note.title}
          </h1>
          
          <div className={`flex mb-6 ${noteIsRTL ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex items-center ${noteIsRTL ? 'space-x-reverse space-x-3' : 'space-x-3'}`}>
              {note.audio_url && (
                <button 
                  onClick={handlePlayAudio}
                  className="flex items-center text-xs text-gray-700 bg-gray-100 rounded-full px-3 py-1 hover:bg-gray-200 transition-colors"
                >
                  <PlayCircle size={14} className={noteIsRTL ? 'ml-1.5' : 'mr-1.5'} />
                  <span>Play Recording</span>
                </button>
              )}
              <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0">
                {note.created_at && new Date(note.created_at).toLocaleDateString()}
                {noteIsRTL ? ' • HE' : note.language && ` • ${note.language.toUpperCase()}`}
              </Card>
            </div>
          </div>
          
          <SummaryDisplay 
            summary={note.summary || ''} 
            isRTL={noteIsRTL} 
          />
        </div>
      </div>
    </div>
  );
};

export default SharedNote;
