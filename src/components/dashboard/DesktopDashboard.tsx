
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import MainSidebar from '@/components/dashboard/MainSidebar';
import MetaSummaryList from '@/components/dashboard/MetaSummaryList';
import PinnedNotes from '@/components/dashboard/PinnedNotes';
import NotesList from '@/components/dashboard/NotesList';
import { Note } from '@/types/notes';
import { UserProfile } from '@/types/notes';

interface DesktopDashboardProps {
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
  onCreateNote: () => void;
}

const DesktopDashboard = ({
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
  onCreateNote
}: DesktopDashboardProps) => {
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
          onCreateNote={onCreateNote}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-gray-900">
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
    </div>
  );
};

export default DesktopDashboard;
