
import { useState } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import { useNotes } from '@/hooks/useNotes';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { useIsMobile } from '@/hooks/use-mobile';
import { useDashboardActions } from '@/hooks/useDashboardActions';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import CreateNoteDialog from '@/components/dashboard/CreateNoteDialog';
import NoteDialog from '@/components/dashboard/NoteDialog';
import MetaSummaryDialog from '@/components/dashboard/MetaSummaryDialog';
import MobileDashboard from '@/components/dashboard/MobileDashboard';
import DesktopDashboard from '@/components/dashboard/DesktopDashboard';

const Index = () => {
  const { session, profile, loading: authLoading } = useSupabaseAuth();
  const { data: userProfile, isLoading: profileLoading } = useProfile();
  const { data: groups = [], isLoading: groupsLoading } = useGroups();
  const { data: notes = [], isLoading: notesLoading } = useNotes('all');
  const isMobile = useIsMobile();
  
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Use dashboard actions hook
  const {
    selectedNote,
    setSelectedNote,
    selectedMetaSummary,
    setSelectedMetaSummary,
    createDialogOpen,
    setCreateDialogOpen,
    handlePinNote,
    pinnedNotes
  } = useDashboardActions(notes);

  // Filter notes based on selected group and search query
  const filteredNotes = notes.filter(note => {
    const matchesGroup = selectedGroup === 'all' || note.group_id === selectedGroup;
    const matchesSearch = !searchQuery || 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (note.summary && note.summary.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesGroup && matchesSearch;
  });

  // Show loading state while checking authentication or loading data
  if (authLoading || profileLoading || groupsLoading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <>
      {isMobile ? (
        <MobileDashboard
          userProfile={userProfile}
          selectedGroup={selectedGroup}
          setSelectedGroup={setSelectedGroup}
          groups={groups}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filteredNotes={filteredNotes}
          pinnedNotes={pinnedNotes}
          notesLoading={notesLoading}
          onNoteClick={(id) => setSelectedNote(id)}
          onPinNote={handlePinNote}
          onMetaSummaryClick={(id) => setSelectedMetaSummary(id)}
          setCreateDialogOpen={setCreateDialogOpen}
        />
      ) : (
        <DesktopDashboard
          userProfile={userProfile}
          selectedGroup={selectedGroup}
          setSelectedGroup={setSelectedGroup}
          groups={groups}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filteredNotes={filteredNotes}
          pinnedNotes={pinnedNotes}
          notesLoading={notesLoading}
          onNoteClick={(id) => setSelectedNote(id)}
          onPinNote={handlePinNote}
          onMetaSummaryClick={(id) => setSelectedMetaSummary(id)}
          onCreateNote={() => setCreateDialogOpen(true)}
        />
      )}
      
      {/* Shared dialogs */}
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
    </>
  );
};

export default Index;
