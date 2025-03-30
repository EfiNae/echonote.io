
import { Search, Plus } from 'lucide-react';
import type { UserProfile } from '@/types/notes';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface DashboardHeaderProps {
  profile: UserProfile | null;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onCreateNote: () => void;
}

const formatDate = () => {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };
  return now.toLocaleDateString('en-US', options);
};

const DashboardHeader = ({ profile, searchQuery, onSearchChange, onCreateNote }: DashboardHeaderProps) => {
  // Get user initials for avatar fallback
  const getInitials = () => {
    if (!profile || !profile.full_name) return '?';
    return profile.full_name
      .split(' ')
      .map(name => name[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="px-8 pt-8 pb-4 border-b border-border/50">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-3xl font-bold text-foreground">
          {profile?.user_type === 'student' ? 'Study Notes' : 'Work Notes'}
        </h1>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder={profile?.user_type === 'student' ? 'Search study notes...' : 'Search work notes...'} 
              className="pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent transition-all shadow-sm bg-background"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          
          {/* Theme Toggle */}
          <ThemeToggle />
          
          <button 
            onClick={onCreateNote}
            className="bg-primary text-primary-foreground p-2 rounded-lg flex items-center hover:bg-primary/90 transition-all shadow-sm"
          >
            <Plus size={20} />
          </button>
          
          {/* User Avatar */}
          <Avatar className="h-9 w-9 border border-border">
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
      <p className="text-md text-muted-foreground">
        {formatDate()}
      </p>
    </div>
  );
};

export default DashboardHeader;
