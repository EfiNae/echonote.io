
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import MetaSummaryList from '@/components/dashboard/MetaSummaryList';
import MetaSummaryDialog from '@/components/dashboard/MetaSummaryDialog';

const Index = () => {
  const navigate = useNavigate();
  const { session, profile, loading: authLoading } = useSupabaseAuth();
  const { data: userProfile, isLoading: profileLoading } = useProfile();
  const { data: groups = [], isLoading: groupsLoading } = useGroups();
  const { data: notes = [], isLoading: notesLoading } = useNotes('all');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [selectedMetaSummary, setSelectedMetaSummary] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // If authenticated but onboarding not completed, redirect to onboarding
    if (session && profile && !profile.onboarding_completed) {
      console.log("Index: Redirecting to onboarding");
      navigate('/onboarding');
    }
  }, [session, profile, navigate]);

  // Filter notes based on selected group and search query
  const filteredNotes = notes.filter(note => {
    const matchesGroup = selectedGroup === 'all' || note.group_id === selectedGroup;
    const matchesSearch = !searchQuery || 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (note.summary && note.summary.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesGroup && matchesSearch;
  });

  // Find pinned notes
  const pinnedNotes = notes.filter(note => note.pinned);

  // Handle note pin toggle
  const handlePinNote = async (noteId: string, isPinned: boolean) => {
    console.log("Toggle pin for note:", noteId, isPinned);
    
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !isPinned })
        .eq('id', noteId);
        
      if (error) throw error;
      
      // Invalidate and refetch notes queries
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      
      toast({
        title: isPinned ? "Note unpinned" : "Note pinned",
        description: isPinned ? "Note has been unpinned" : "Note has been pinned",
      });
    } catch (error) {
      console.error('Error toggling pin status:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "Failed to update pin status",
      });
    }
  };

  // Show loading state while checking authentication or loading data
  if (authLoading || profileLoading || groupsLoading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Main sidebar */}
      <MainSidebar 
        profile={userProfile}
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader 
          profile={userProfile}
          onCreateNote={() => setCreateDialogOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-gray-900">
          {/* Meta-summaries section */}
          <MetaSummaryList onMetaSummaryClick={(id) => setSelectedMetaSummary(id)} />
          
          {/* Pinned notes section */}
          {pinnedNotes.length > 0 && (
            <PinnedNotes 
              notes={pinnedNotes} 
              onNoteClick={(id) => setSelectedNote(id)}
              onPinNote={handlePinNote}
            />
          )}
          
          {/* Regular notes list */}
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
      
      <MetaSummaryDialog 
        metaSummaryId={selectedMetaSummary} 
        open={!!selectedMetaSummary} 
        onOpenChange={() => setSelectedMetaSummary(null)}
      />
    </div>
  );
};

export default Index;
