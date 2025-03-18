
import { useState } from 'react';
import { useToast } from "@/components/ui/use-toast";
import { supabase } from '@/integrations/supabase/client';
import Sidebar from '@/components/dashboard/Sidebar';
import NotesList from '@/components/dashboard/NotesList';
import PinnedNotes from '@/components/dashboard/PinnedNotes';
import NoteDialog from '@/components/dashboard/NoteDialog';
import CreateNoteDialog from '@/components/dashboard/CreateNoteDialog';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import CreateNoteButton from '@/components/dashboard/CreateNoteButton';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import { useNotes } from '@/hooks/useNotes';
import type { Note } from '@/types/notes';
import { useQueryClient } from '@tanstack/react-query';

const Dashboard = () => {
  const { toast } = useToast();
  const [showNewNoteDialog, setShowNewNoteDialog] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [expandedNote, setExpandedNote] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const { data: notes = [], refetch: refetchNotes } = useNotes(selectedGroup);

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

  const handleNoteCreated = async () => {
    console.log('Note created, refreshing notes...');
    await queryClient.invalidateQueries({ queryKey: ['notes'] });
    setShowNewNoteDialog(false);
    toast({
      title: "Note created",
      description: "Your note has been created successfully.",
    });
  };

  const handleNoteUpdated = async () => {
    console.log('Note updated, refreshing notes...');
    await queryClient.invalidateQueries({ queryKey: ['notes'] });
    toast({
      title: "Note updated",
      description: "Your note has been updated successfully.",
    });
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
          <DashboardHeader
            profile={profile}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onCreateNote={() => setShowNewNoteDialog(true)}
          />
          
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

            <CreateNoteButton onClick={() => setShowNewNoteDialog(true)} />
          </div>
        </div>
      </div>
      
      {showNewNoteDialog && (
        <CreateNoteDialog 
          onClose={() => setShowNewNoteDialog(false)} 
          onNoteCreated={handleNoteCreated}
        />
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
