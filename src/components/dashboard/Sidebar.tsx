
import { Link, useLocation } from 'react-router-dom';
import { Home, Edit, Bookmark, Settings, Plus, MessageSquare } from 'lucide-react';
import { Group } from '@/types/notes';

interface SidebarProps {
  profile: {
    first_name?: string;
    last_name?: string;
    user_type?: 'student' | 'professional';
  } | null;
  selectedGroup: string;
  groups: Group[];
  setSelectedGroup: (groupId: string) => void;
}

const Sidebar = ({ profile, selectedGroup, groups, setSelectedGroup }: SidebarProps) => {
  const location = useLocation();
  
  return (
    <div className="w-64 bg-white flex flex-col shadow-sm">
      <div className="p-6">
        <div className="flex items-center">
          <svg viewBox="0 0 24 24" className="w-8 h-8 text-primary" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19.5 12.5C19.5 11.12 20.62 10 22 10V9C22 5 21 4 17 4H7C3 4 2 5 2 9V9.5C3.38 9.5 4.5 10.62 4.5 12C4.5 13.38 3.38 14.5 2 14.5V15C2 19 3 20 7 20H17C21 20 22 19 22 15C20.62 15 19.5 13.88 19.5 12.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M10 4V20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 5"/>
          </svg>
          <h1 className="text-xl font-bold ml-2 text-gray-800">EchoNote</h1>
        </div>
      </div>
      
      <nav className="flex-1 px-4 pb-4">
        <div className="mb-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-2">MAIN</h2>
          <ul className="space-y-1">
            <li>
              <Link 
                to="/" 
                className={`flex items-center w-full p-2 rounded-lg ${
                  location.pathname === '/' ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-surface'
                } transition-all`}
              >
                <Home className="mr-3" size={18} />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link 
                to="/brainstorming" 
                className={`flex items-center w-full p-2 rounded-lg ${
                  location.pathname === '/brainstorming' ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-surface'
                } transition-all`}
              >
                <MessageSquare className="mr-3" size={18} />
                <span>Brainstorming</span>
              </Link>
            </li>
            <li>
              <button className="flex items-center w-full p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all">
                <Bookmark className="mr-3" size={18} />
                <span>Saved</span>
              </button>
            </li>
            <li>
              <Link 
                to="/settings"
                className={`flex items-center w-full p-2 rounded-lg ${
                  location.pathname === '/settings' ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-surface'
                } transition-all`}
              >
                <Settings className="mr-3" size={18} />
                <span>Settings</span>
              </Link>
            </li>
          </ul>
        </div>
        
        <div>
          <div className="flex items-center justify-between mb-3 px-2">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">GROUPS</h2>
            <button className="text-muted-foreground hover:text-primary transition-colors">
              <Plus size={16} />
            </button>
          </div>
          <ul className="space-y-1">
            {groups.map(group => (
              <li key={group.id}>
                <div className="flex items-center group relative">
                  <button 
                    onClick={() => setSelectedGroup(group.id)}
                    className={`flex items-center w-full p-2 rounded-lg ${
                      selectedGroup === group.id 
                        ? 'bg-gray-100 text-gray-900 font-medium' 
                        : 'text-gray-700 hover:bg-gray-100'
                    } transition-all`}
                  >
                    <div className={`w-3 h-3 rounded-full mr-3 ${group.color}`}></div>
                    <span>{group.name}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      
      <div className="p-4 border-t border-gray-100 mt-auto">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-primary-foreground font-semibold shadow-sm">
            {profile?.first_name?.[0]}{profile?.last_name?.[0]}
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-gray-800">{profile?.first_name} {profile?.last_name}</p>
            <div className="flex items-center">
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {profile?.user_type === 'student' ? 'Student' : 'Professional'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
