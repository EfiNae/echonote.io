
import { useState } from 'react';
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
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Index = () => {
  const navigate = useNavigate();
  const { session, profile, loading: authLoading } = useSupabaseAuth();
  const { data: userProfile, isLoading: profileLoading } = useProfile();
  const { data: groups = [], isLoading: groupsLoading } = useGroups();
  const { data: notes = [], isLoading: notesLoading } = useNotes('all');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [selectedMetaSummary, setSelectedMetaSummary] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  // Mobile layout
  if (isMobile) {
    return (
      <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
        {/* Mobile Header */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <div className="flex items-center">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="mr-2">
                  <Menu className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[250px] p-0">
                <MainSidebar 
                  profile={userProfile}
                  selectedGroup={selectedGroup}
                  groups={groups}
                  setSelectedGroup={(groupId) => {
                    setSelectedGroup(groupId);
                    setMobileMenuOpen(false);
                  }}
                  isMobileSheet={true}
                />
              </SheetContent>
            </Sheet>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">EchoNote</h1>
          </div>
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setCreateDialogOpen(true)}
              className="text-gray-600 dark:text-gray-300"
            >
              Create
            </Button>
          </div>
        </div>
        
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto pb-16">
          {/* Search Bar */}
          <div className="p-4">
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            />
          </div>
          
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
  }

  // Desktop layout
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
