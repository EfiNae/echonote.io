
import React from 'react';
import { useLocation } from 'react-router-dom';
import { Group } from '@/types/notes';
import { 
  Sidebar, 
  SidebarBody, 
  Logo, 
  SidebarLink 
} from '@/components/ui/sidebar';
import { Home, MessageSquare, Bookmark, Settings, Plus } from 'lucide-react';

interface MainSidebarProps {
  profile: {
    first_name?: string;
    last_name?: string;
    user_type?: 'student' | 'professional';
  } | null;
  selectedGroup: string;
  groups: Group[];
  setSelectedGroup: (groupId: string) => void;
}

const MainSidebar = ({ 
  profile, 
  selectedGroup, 
  groups, 
  setSelectedGroup 
}: MainSidebarProps) => {
  const location = useLocation();
  
  // Main navigation links
  const mainLinks = [
    { label: "Dashboard", href: "/", icon: <Home className="h-5 w-5" /> },
    { label: "Brainstorming", href: "/brainstorming", icon: <MessageSquare className="h-5 w-5" /> },
    { label: "Saved", href: "/saved", icon: <Bookmark className="h-5 w-5" /> },
    { label: "Settings", href: "/settings", icon: <Settings className="h-5 w-5" /> },
  ];
  
  return (
    <Sidebar>
      <SidebarBody>
        <div className="flex flex-col h-full">
          <div className="p-6">
            <Logo />
          </div>
          
          <div className="flex-1 px-4 pb-4">
            <div className="mb-6">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-2">MAIN</h2>
              <div className="space-y-1">
                {mainLinks.map((link) => (
                  <SidebarLink
                    key={link.href}
                    link={{
                      label: link.label,
                      href: link.href,
                      icon: link.icon
                    }}
                    isActive={location.pathname === link.href}
                  />
                ))}
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-3 px-2">
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">GROUPS</h2>
                <button className="text-gray-500 hover:text-indigo-600 transition-colors">
                  <Plus size={16} />
                </button>
              </div>
              <div className="space-y-1">
                {groups.map(group => (
                  <div key={group.id} className="flex items-center group relative">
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
                ))}
              </div>
            </div>
          </div>
          
          <div className="p-4 border-t border-gray-100 mt-auto">
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold shadow-sm">
                {profile?.first_name?.[0]}{profile?.last_name?.[0]}
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-800">{profile?.first_name} {profile?.last_name}</p>
                <div className="flex items-center">
                  <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                    {profile?.user_type === 'student' ? 'Student' : 'Professional'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarBody>
    </Sidebar>
  );
};

export default MainSidebar;
