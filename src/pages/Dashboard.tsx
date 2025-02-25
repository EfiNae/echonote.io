
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import Sidebar from '@/components/dashboard/Sidebar';
import NotesList from '@/components/dashboard/NotesList';
import PinnedNotes from '@/components/dashboard/PinnedNotes';
import NoteDialog from '@/components/dashboard/NoteDialog';
import CreateNoteDialog from '@/components/dashboard/CreateNoteDialog';
import type { Note, UserProfile } from '@/types/notes';

const formatDate = () => {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };
  return now.toLocaleDateString('en-US', options);
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showNewNoteDialog, setShowNewNoteDialog] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [expandedNote, setExpandedNote] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
        return null;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('user_type, first_name, last_name')
        .eq('id', session.user.id)
        .maybeSingle();

      if (error) throw error;
      return profile;
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('note_groups')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const { data: notes = [], refetch: refetchNotes } = useQuery({
    queryKey: ['notes', selectedGroup],
    queryFn: async () => {
      let query = supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return data as Note[];
    },
  });

  const filteredNotes = notes.filter(note => {
    const matchesSearch = searchQuery.length === 0 ||
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.summary?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const pinnedNotes = filteredNotes.filter(note => note.pinned);
  const unpinnedNotes = filteredNotes.filter(note => !note.pinned);

  const handleTogglePin = async (noteId: string, currentPinned: boolean) => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !currentPinned })
        .eq('id', noteId);

      if (error) throw error;
      refetchNotes();
      
      toast({
        title: currentPinned ? "Note unpinned" : "Note pinned",
        description: "Your note has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating note",
        description: error.message,
      });
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', noteId);

      if (error) throw error;
      refetchNotes();
      setExpandedNote(null);
      
      toast({
        title: "Note deleted",
        description: "Your note has been deleted successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting note",
        description: error.message,
      });
    }
  };

  const currentNote = expandedNote ? notes.find(note => note.id === expandedNote) : null;

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar 
        profile={profile} 
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="px-8 pt-8 pb-4">
            <div className="flex justify-between items-center mb-2">
              <h1 className="text-3xl font-bold text-gray-800">
                {profile?.user_type === 'student' ? 'Study Notes' : 'Work Notes'}
              </h1>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder={profile?.user_type === 'student' ? 'Search study notes...' : 'Search work notes...'} 
                    className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm bg-gray-50"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                <button 
                  onClick={() => setShowNewNoteDialog(true)}
                  className="bg-indigo-600 text-white p-2 rounded-lg flex items-center hover:bg-indigo-700 transition-all shadow-sm"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>
            <p className="text-md text-gray-500">
              {formatDate()}
            </p>
          </div>
          
          <div className="px-8 pb-8">
            <PinnedNotes 
              notes={pinnedNotes}
              onNoteClick={(noteId) => setExpandedNote(noteId)}
              onPinNote={handleTogglePin}
            />
            
            <div className="flex items-center mb-4">
              <h2 className="text-sm font-medium text-gray-600">All Notes</h2>
            </div>
            
            <NotesList 
              notes={unpinnedNotes}
              onNoteClick={(noteId) => setExpandedNote(noteId)}
              onPinNote={handleTogglePin}
            />

            <div 
              onClick={() => setShowNewNoteDialog(true)}
              className="bg-white rounded-lg border border-dashed border-gray-300 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50 transition-all flex items-center justify-center"
              style={{ minHeight: '200px' }}
            >
              <div className="flex flex-col items-center p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-3">
                  <Plus size={24} className="text-indigo-600" />
                </div>
                <span className="text-gray-600 font-medium">Create new note</span>
                <p className="text-xs text-gray-400 mt-1">Click to add a new note</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {showNewNoteDialog && (
        <CreateNoteDialog onClose={() => setShowNewNoteDialog(false)} />
      )}
      
      {expandedNote && currentNote && (
        <NoteDialog
          note={currentNote}
          onClose={() => setExpandedNote(null)}
          onPin={handleTogglePin}
          onDelete={handleDeleteNote}
        />
      )}
    </div>
  );
};

export default Dashboard;

