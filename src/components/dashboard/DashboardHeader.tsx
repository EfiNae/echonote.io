
import { Search, Plus } from 'lucide-react';
import type { UserProfile } from '@/types/notes';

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
    <div className="px-6 pt-6 pb-4 border-b border-gray-200 bg-white">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-bold text-gray-800">
          {profile?.user_type === 'student' ? 'Study Notes' : 'Work Notes'}
        </h1>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder={profile?.user_type === 'student' ? 'Search study notes...' : 'Search work notes...'} 
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm bg-gray-50"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          
          <button 
            onClick={onCreateNote}
            className="bg-indigo-600 text-white p-2 rounded-lg flex items-center hover:bg-indigo-700 transition-all shadow-sm"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>
      <p className="text-md text-gray-500">
        {formatDate()}
      </p>
    </div>
  );
};

export default DashboardHeader;
