
import { useRef, useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ProfileHeader } from '@/components/shared/ProfileHeader';
import CreateNoteButton from './CreateNoteButton';
import { ProfileInfo } from '@/types/profile';
import MetaSummaryButton from './metaSummary/MetaSummaryButton';

interface DashboardHeaderProps {
  profile?: ProfileInfo | null;
  onCreateNote: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const DashboardHeader = ({
  profile,
  onCreateNote,
  searchQuery,
  onSearchChange
}: DashboardHeaderProps) => {
  const searchRef = useRef<HTMLInputElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  
  // Check if screen is mobile size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);
  
  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // "/" key focuses the search input
      if (e.key === '/' && e.target !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  
  return (
    <div className="p-4 border-b flex flex-col gap-4 bg-background">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">Notes</h1>
        <ProfileHeader profile={profile} />
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
        <div className="relative flex-grow">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            ref={searchRef}
            type="search"
            placeholder="Search notes..."
            className="pl-9 w-full"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {!isMobile && (
            <div className="absolute right-3 top-2 bg-muted text-muted-foreground text-xs px-1.5 py-0.5 rounded border">
              /
            </div>
          )}
        </div>
        
        <div className="flex gap-2 justify-end">
          <MetaSummaryButton />
          <CreateNoteButton onClick={onCreateNote} />
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
