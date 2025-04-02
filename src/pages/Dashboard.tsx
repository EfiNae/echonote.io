
import { useState } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import NotesList from '@/components/dashboard/NotesList';
import CreateNoteDialog from '@/components/dashboard/CreateNoteDialog';
import MainSidebar from '@/components/dashboard/MainSidebar';
import { useNotes } from '@/hooks/useNotes';
import PinnedNotes from '@/components/dashboard/PinnedNotes';
import NoteDialog from '@/components/dashboard/NoteDialog';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import CreateMetaSummaryButton from '@/components/dashboard/CreateMetaSummaryButton';
import CreateMetaSummaryDialog from '@/components/dashboard/CreateMetaSummaryDialog';
import MetaSummariesList from '@/components/dashboard/MetaSummariesList';
import MetaSummaryDialog from '@/components/dashboard/MetaSummaryDialog';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';

const Dashboard = () => {
  const { profile } = useSupabaseAuth();
  const { data: userProfile } = useProfile();
  const { data: groups = [] } = useGroups();
  const { data: notes = [], isLoading: notesLoading } = useNotes('all');
  const { metaSummaries, isLoading: metaSummariesLoading, deleteMetaSummary, isDeleting } = useMetaSummaries();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createMetaSummaryDialogOpen, setCreateMetaSummaryDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [selectedMetaSummary, setSelectedMetaSummary] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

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
          {pinnedNotes.length > 0 && (
            <PinnedNotes 
              notes={pinnedNotes} 
              onNoteClick={(id) => setSelectedNote(id)}
              onPinNote={handlePinNote}
            />
          )}
          
          {/* New Meta-Summaries Section */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-800 dark:text-gray-200">Meta-Summaries</h2>
              <CreateMetaSummaryButton onClick={() => setCreateMetaSummaryDialogOpen(true)} />
            </div>
            <MetaSummariesList
              metaSummaries={metaSummaries}
              isLoading={metaSummariesLoading}
              onMetaSummaryClick={(id) => setSelectedMetaSummary(id)}
              onDelete={deleteMetaSummary}
              isDeleting={isDeleting}
            />
          </div>
          
          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-4">Notes</h2>
            <NotesList 
              notes={filteredNotes} 
              loading={notesLoading}
              onNoteClick={(id) => setSelectedNote(id)}
              onPinNote={handlePinNote}
            />
          </div>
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
      
      <CreateMetaSummaryDialog
        isOpen={createMetaSummaryDialogOpen}
        onClose={() => setCreateMetaSummaryDialogOpen(false)}
      />
      
      <MetaSummaryDialog
        metaSummaryId={selectedMetaSummary}
        open={!!selectedMetaSummary}
        onOpenChange={() => setSelectedMetaSummary(null)}
      />
    </div>
  );
};

export default Dashboard;
