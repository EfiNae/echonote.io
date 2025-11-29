
import { useState } from 'react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import UnifiedSidebar from '@/components/shared/UnifiedSidebar';
import MetaSummaryList from '@/components/dashboard/MetaSummaryList';
import PinnedNotes from '@/components/dashboard/PinnedNotes';
import NotesList from '@/components/dashboard/NotesList';
import { Note } from '@/types/notes';
import { UserProfile } from '@/types/notes';

interface MobileDashboardProps {
  userProfile: UserProfile | null;
  selectedGroup: string;
  setSelectedGroup: (groupId: string) => void;
  groups: any[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredNotes: Note[];
  pinnedNotes: Note[];
  notesLoading: boolean;
  onNoteClick: (id: string) => void;
  onPinNote: (noteId: string, isPinned: boolean) => void;
  onMetaSummaryClick: (id: string) => void;
  setCreateDialogOpen: (open: boolean) => void;
}

const MobileDashboard = ({
  userProfile,
  selectedGroup,
  setSelectedGroup,
  groups,
  searchQuery,
  setSearchQuery,
  filteredNotes,
  pinnedNotes,
  notesLoading,
  onNoteClick,
  onPinNote,
  onMetaSummaryClick,
  setCreateDialogOpen
}: MobileDashboardProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Mobile Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-2">
                <Menu className="h-5 w-5 text-muted-foreground" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[250px] p-0">
              <UnifiedSidebar
                profile={userProfile}
                selectedGroup={selectedGroup}
                groups={groups}
                setSelectedGroup={(groupId) => {
                  setSelectedGroup(groupId);
                  setMobileMenuOpen(false);
                }}
                isMobileSheet={true}
                onClose={() => setMobileMenuOpen(false)}
              />
            </SheetContent>
          </Sheet>
          <h1 className="font-display text-xl font-bold text-foreground">EchoNote</h1>
        </div>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCreateDialogOpen(true)}
            className="text-muted-foreground hover:text-foreground"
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
            className="w-full p-2 border rounded-input bg-surface border-border text-foreground placeholder:text-muted-foreground"
          />
        </div>
        
        {/* Meta-summaries section */}
        <MetaSummaryList onMetaSummaryClick={onMetaSummaryClick} />
        
        {/* Pinned notes section */}
        {pinnedNotes.length > 0 && (
          <PinnedNotes 
            notes={pinnedNotes} 
            onNoteClick={onNoteClick}
            onPinNote={onPinNote}
          />
        )}
        
        {/* Regular notes list */}
        <NotesList 
          notes={filteredNotes} 
          loading={notesLoading}
          onNoteClick={onNoteClick}
          onPinNote={onPinNote}
        />
      </div>
    </div>
  );
};

export default MobileDashboard;
