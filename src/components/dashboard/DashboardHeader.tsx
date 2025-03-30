
import { Search, Plus } from 'lucide-react';
import type { UserProfile } from '@/types/notes';
import { Button } from '../ui/button';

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
  return (
    <div className="px-6 md:px-8 pt-6 pb-3 border-b border-gray-100 dark:border-gray-800">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-gray-800 dark:text-gray-100 tracking-tight">
            {profile?.user_type === 'student' ? 'Study Notes' : 'Work Notes'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {formatDate()}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder={profile?.user_type === 'student' ? 'Search study notes...' : 'Search work notes...'} 
              className="pl-9 pr-4 py-2 h-9 w-full sm:w-64 md:w-80 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm bg-white dark:bg-gray-900 dark:text-gray-200"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          
          <Button
            onClick={onCreateNote}
            variant="default"
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
          >
            <Plus size={16} className="mr-1" />
            New
          </Button>
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
