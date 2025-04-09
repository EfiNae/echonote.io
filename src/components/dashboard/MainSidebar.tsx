import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MessageSquare, Bookmark, Settings, FolderClosed, Plus } from 'lucide-react';
import { Group } from '@/types/notes';
import { 
  Sidebar, 
  SidebarBody, 
  SidebarLink,
  Logo, 
  LogoIcon 
} from '@/components/ui/sidebar-new';
import { Button } from '@/components/ui/button';

interface MainSidebarProps {
  profile: {
    first_name?: string;
    last_name?: string;
    user_type?: 'student' | 'professional';
  } | null;
  selectedGroup: string;
  groups: Group[];
  setSelectedGroup: (groupId: string) => void;
  isMobileSheet?: boolean;
}

const MainSidebar = ({ profile, selectedGroup, groups, setSelectedGroup, isMobileSheet = false }: MainSidebarProps) => {
  const location = useLocation();
  const [open, setOpen] = useState(true);

  const mainLinks = [
    {
      label: "Dashboard",
      href: "/",
      icon: <Home className="text-gray-700 dark:text-gray-200 h-5 w-5 flex-shrink-0" />,
    },
    {
      label: "Brainstorming",
      href: "/brainstorming",
      icon: <MessageSquare className="text-gray-700 dark:text-gray-200 h-5 w-5 flex-shrink-0" />,
    },
    {
      label: "Saved",
      href: "/saved",
      icon: <Bookmark className="text-gray-700 dark:text-gray-200 h-5 w-5 flex-shrink-0" />,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: <Settings className="text-gray-700 dark:text-gray-200 h-5 w-5 flex-shrink-0" />,
    },
  ];

  const handleCreateGroup = () => {
    console.log("Create new group");
    // Implement group creation logic here
  };

  // If it's inside a mobile sheet, we need to modify the styling
  if (isMobileSheet) {
    return (
      <div className="h-full flex flex-col overflow-hidden bg-white dark:bg-gray-800">
        <div className="p-4 border-b dark:border-gray-700">
          <Logo />
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {/* Main Navigation */}
          <div className="p-4">
            <div className="text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider mb-3">
              MAIN
            </div>
            <div className="flex flex-col gap-2">
              {mainLinks.map((link) => (
                <Link 
                  key={link.href} 
                  to={link.href} 
                  className={`flex items-center gap-2 py-2 px-2 rounded-md transition-colors ${
                    link.href === '/' 
                      ? location.pathname === '/'
                      : location.pathname.startsWith(link.href) 
                        ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' 
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {link.icon}
                  <span className="text-sm">{link.label}</span>
                </Link>
              ))}
            </div>
          </div>
          
          {/* Groups Section */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                GROUPS
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-gray-500 hover:text-indigo-600 transition-colors rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-400 dark:hover:text-indigo-400"
                onClick={handleCreateGroup}
                title="Create new group"
              >
                <Plus size={16} />
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              {groups.map(group => (
                <div key={group.id} className="flex items-center group relative">
                  <button 
                    onClick={() => setSelectedGroup(group.id)}
                    className={`flex items-center gap-2 py-2 px-2 rounded-md w-full ${
                      selectedGroup === group.id 
                        ? 'bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-indigo-600 dark:hover:text-indigo-400'
                    } transition-colors`}
                  >
                    <FolderClosed className="h-4 w-4 flex-shrink-0" />
                    <span className="text-sm">
                      {group.name}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* User profile */}
        {profile && (
          <div className="p-4 border-t dark:border-gray-700">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-medium">
                {profile.first_name ? profile.first_name[0] : '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate">
                  {profile.first_name} {profile.last_name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {profile.user_type === 'student' ? 'Student' : 'Professional'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <Sidebar open={open} setOpen={setOpen}>
      <SidebarBody className="justify-between gap-10 dark:bg-gray-800">
        <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
          {/* Logo */}
          <div className="mb-6">
            {open ? <Logo /> : <LogoIcon />}
          </div>
          
          {/* Main Navigation */}
          <div className="mb-6">
            {open && (
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider mb-3 px-2">
                MAIN
              </div>
            )}
            <div className="flex flex-col gap-2">
              {mainLinks.map((link) => (
                <SidebarLink 
                  key={link.href} 
                  link={link}
                  isActive={
                    link.href === '/' 
                      ? location.pathname === '/'
                      : location.pathname.startsWith(link.href)
                  }
                  className="dark:hover:bg-gray-700 dark:text-gray-200"
                />
              ))}
            </div>
          </div>
          
          {/* Groups Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              {open && (
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider px-2">
                  GROUPS
                </div>
              )}
              <Button
                variant="ghost"
                size="icon"
                className={`h-6 w-6 text-gray-500 hover:text-indigo-600 transition-colors rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-400 dark:hover:text-indigo-400 ${!open ? 'mx-auto' : ''}`}
                onClick={handleCreateGroup}
                title="Create new group"
              >
                <Plus size={16} />
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              {groups.map(group => (
                <div key={group.id} className="flex items-center group relative">
                  <button 
                    onClick={() => setSelectedGroup(group.id)}
                    className={`flex items-center gap-2 py-2 px-2 rounded-md w-full ${
                      selectedGroup === group.id 
                        ? 'bg-gray-100 dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-indigo-600 dark:hover:text-indigo-400'
                    } transition-colors`}
                  >
                    <FolderClosed className="h-4 w-4 flex-shrink-0" />
                    {open && (
                      <span className={`text-sm transition-all duration-150 ${
                        selectedGroup === group.id ? 'text-indigo-600 dark:text-indigo-400' : ''
                      }`}>
                        {group.name}
                      </span>
                    )}
                  </button>
                </div>
              ))}
              
              {groups.length === 0 && open && (
                <div className="text-sm text-gray-500 dark:text-gray-400 px-2 py-2">
                  No groups created yet
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* User Profile Section */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <div className="flex items-center gap-2 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold">
              {profile?.first_name?.[0]}{profile?.last_name?.[0]}
            </div>
            {open && (
              <div className="flex flex-col">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{profile?.first_name} {profile?.last_name}</p>
                <span className="text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-300 px-2 py-0.5 rounded-full">
                  {profile?.user_type === 'student' ? 'Student' : 'Professional'}
                </span>
              </div>
            )}
          </div>
        </div>
      </SidebarBody>
    </Sidebar>
  );
};

export default MainSidebar;
