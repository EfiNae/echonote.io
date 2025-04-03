
// Update to import DashboardActions instead of CreateNoteButton
import React from 'react';
import { Search } from 'lucide-react';
import { Input } from '../ui/input';
import { UserProfile } from '@/types/notes';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '../ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import DashboardActions from './DashboardActions';

interface DashboardHeaderProps {
  profile?: UserProfile;
  onCreateNote: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ 
  profile, 
  onCreateNote,
  searchQuery,
  onSearchChange
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  return (
    <div className={`sticky top-0 z-10 ${isDarkMode ? 'bg-gray-900/95 border-gray-800' : 'bg-white/80 border-gray-200'} backdrop-blur-md border-b p-4 flex flex-col gap-2`}>
      <div className="flex justify-between items-center">
        <h1 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
          {profile?.first_name ? `${profile.first_name}'s Notes` : 'My Notes'}
        </h1>
        <div className="flex gap-2 items-center">
          <ThemeToggle />
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-64 md:w-80 lg:w-96">
          <Search className={`absolute left-2 top-2.5 h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
          <Input
            type="search"
            placeholder="Search notes..."
            className={`pl-8 w-full ${isDarkMode ? 'bg-gray-800 border-gray-700 focus:border-gray-600 text-white' : ''}`}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        
        <DashboardActions onCreateNote={onCreateNote} />
      </div>
    </div>
  );
};

export default DashboardHeader;
