
import { Search, Plus } from 'lucide-react';
import type { UserProfile } from '@/types/notes';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { formatDateHeader } from '@/utils/date';

interface DashboardHeaderProps {
  profile: UserProfile | null;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onCreateNote: () => void;
}

const DashboardHeader = ({ profile, searchQuery, onSearchChange, onCreateNote }: DashboardHeaderProps) => {
  return (
    <div className="px-8 pt-8 pb-4">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
          {profile?.user_type === 'student' ? 'Study Notes' : 'Work Notes'}
        </h1>
        <div className="flex items-center space-x-2">
          <ThemeToggle />
          
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
            <input 
              type="text" 
              placeholder={profile?.user_type === 'student' ? 'Search study notes...' : 'Search work notes...'} 
              className="pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm bg-gray-50 dark:bg-gray-800 dark:text-gray-300"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          
          <button 
            onClick={onCreateNote}
            className="bg-indigo-600 dark:bg-indigo-500 text-white p-2 rounded-lg flex items-center hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all shadow-sm"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>
      <p className="text-md text-gray-500 dark:text-gray-400">
        {formatDateHeader()}
      </p>
    </div>
  );
};

export default DashboardHeader;
