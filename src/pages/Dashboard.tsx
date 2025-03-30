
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

const Dashboard = () => {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const { data: notes = [], isLoading: notesLoading } = useNotes();
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        navigate("/auth");
      } else {
        setIsAuthenticated(true);
      }
      setAuthChecking(false);
    };
    
    checkAuth();
  }, [navigate]);

  // Filter notes based on selected group
  const filteredNotes = selectedGroup === 'all'
    ? notes
    : notes.filter(note => note.group_id === selectedGroup);

  // Find pinned notes
  const pinnedNotes = notes.filter(note => note.is_pinned);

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
          onCreateNote={() => setCreateDialogOpen(true)}
        />
        
        <div className="flex-1 overflow-y-auto p-6">
          {pinnedNotes.length > 0 && (
            <PinnedNotes 
              notes={pinnedNotes} 
              onNoteClick={(id) => setSelectedNote(id)}
            />
          )}
          
          <NotesList 
            notes={filteredNotes} 
            isLoading={notesLoading}
            onNoteClick={(id) => setSelectedNote(id)}
          />
        </div>
      </div>
      
      {/* Dialogs */}
      <CreateNoteDialog 
        open={createDialogOpen} 
        onOpenChange={setCreateDialogOpen} 
      />
      
      <NoteDialog 
        noteId={selectedNote} 
        open={!!selectedNote} 
        onOpenChange={() => setSelectedNote(null)}
      />
    </div>
  );
};

export default Dashboard;
