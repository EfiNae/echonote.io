
import { UserProfile } from '@/types/notes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, PlusCircle, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '@/components/ThemeToggle';

interface DashboardHeaderProps {
  profile: UserProfile | null;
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
  const initials = profile?.first_name && profile?.last_name 
    ? `${profile.first_name[0]}${profile.last_name[0]}`
    : 'U';

  return (
    <div className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 sticky top-0 z-10">
      <div className="flex items-center justify-between h-16 px-4 md:px-6 lg:px-8">
        <div className="flex items-center gap-4 flex-1">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white hidden md:block">Dashboard</h1>
          
          <div className="relative w-full max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500 dark:text-gray-400" />
            <Input
              type="search"
              placeholder="Search notes..."
              className="w-full pl-8 bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Add the theme toggle component */}
          <ThemeToggle />
          
          <Button 
            onClick={onCreateNote}
            className="hidden md:flex"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Note
          </Button>
          
          <Button
            onClick={onCreateNote} 
            size="icon"
            className="md:hidden"
          >
            <PlusCircle className="h-5 w-5" />
            <span className="sr-only">Create Note</span>
          </Button>

          <Link to="/settings">
            <Button variant="ghost" size="icon" className="rounded-full">
              <Settings className="h-5 w-5 text-gray-600 dark:text-gray-300" />
              <span className="sr-only">Settings</span>
            </Button>
          </Link>
          
          <Link to="/settings">
            <Avatar className="h-8 w-8">
              {/* Since there's no avatar_url in the UserProfile type, we'll only use the fallback */}
              <AvatarFallback className="bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">{initials}</AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
