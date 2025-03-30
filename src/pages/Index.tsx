
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import NotesList from '@/components/dashboard/NotesList';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import CreateNoteDialog from '@/components/dashboard/CreateNoteDialog';
import MainSidebar from '@/components/dashboard/MainSidebar';
import { useNotes } from '@/hooks/useNotes';
import PinnedNotes from '@/components/dashboard/PinnedNotes';
import NoteDialog from '@/components/dashboard/NoteDialog';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

const Index = () => {
  const navigate = useNavigate();
  const { checkSession } = useSupabaseAuth();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const { data: notes = [], isLoading: notesLoading } = useNotes('all');
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const checkAuth = async () => {
      const result = await checkSession();
      if (!result?.session) {
        navigate("/auth");
      } else if (result?.profile && !result.profile.onboarding_completed) {
        navigate("/onboarding");
      } else {
        setIsAuthenticated(true);
      }
      setAuthChecking(false);
    };
    
    checkAuth();
  }, [navigate, checkSession]);

  // Filter notes based on selected group and search query
  const filteredNotes = notes.filter(note => {
    // Fix: Use optional chaining for group_id since it's now optional
    const matchesGroup = selectedGroup === 'all' || note.group_id === selectedGroup;
    const matchesSearch = !searchQuery || 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (note.summary && note.summary.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesGroup && matchesSearch;
  });

  // Find pinned notes
  const pinnedNotes = notes.filter(note => note.pinned);

  // Handle note pin toggle
  const handlePinNote = (noteId: string, isPinned: boolean) => {
    // Logic would be implemented here
    console.log("Toggle pin for note:", noteId, isPinned);
  };

  // Show loading state while checking authentication
  if (authChecking) {
    return <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Main sidebar */}
      <MainSidebar 
        profile={profile}
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader 
          profile={profile}
          onCreateNote={() => setCreateDialogOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        
        <div className="flex-1 overflow-y-auto p-6">
          {pinnedNotes.length > 0 && (
            <PinnedNotes 
              notes={pinnedNotes} 
              onNoteClick={(id) => setSelectedNote(id)}
              onPinNote={handlePinNote}
            />
          )}
          
          <NotesList 
            notes={filteredNotes} 
            loading={notesLoading}
            onNoteClick={(id) => setSelectedNote(id)}
            onPinNote={handlePinNote}
          />
        </div>
      </div>
      
      {/* Dialogs */}
      <CreateNoteDialog 
        isOpen={createDialogOpen} 
        onClose={() => setCreateDialogOpen(false)} 
      />
      
      <NoteDialog 
        noteId={selectedNote} 
        open={!!selectedNote} 
        onOpenChange={() => setSelectedNote(null)}
      />
    </div>
  );
};

export default Index;
