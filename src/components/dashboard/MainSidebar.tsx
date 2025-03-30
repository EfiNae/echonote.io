
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MessageSquare, Bookmark, Settings, FolderClosed, Plus } from 'lucide-react';
import { Group } from '@/types/notes';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Import directly from specific files
import { SidebarProvider, useSidebar } from '@/components/ui/sidebar/sidebar-context';
import { Sidebar } from '@/components/ui/sidebar/sidebar-components';
import { SidebarContent } from '@/components/ui/sidebar';
import { Logo, LogoIcon } from '@/components/ui/sidebar/sidebar-logo';
import { SidebarLink } from '@/components/ui/sidebar/sidebar-link';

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

const MainSidebarContent = ({ profile, selectedGroup, groups, setSelectedGroup }: MainSidebarProps) => {
  const location = useLocation();
  const { open } = useSidebar();

  const mainLinks = [
    {
      label: "Dashboard",
      href: "/",
      icon: <Home className="text-neutral-700 dark:text-neutral-200 h-5 w-5 flex-shrink-0" />,
    },
    {
      label: "Brainstorming",
      href: "/brainstorming",
      icon: <MessageSquare className="text-neutral-700 dark:text-neutral-200 h-5 w-5 flex-shrink-0" />,
    },
    {
      label: "Saved",
      href: "/saved",
      icon: <Bookmark className="text-neutral-700 dark:text-neutral-200 h-5 w-5 flex-shrink-0" />,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: <Settings className="text-neutral-700 dark:text-neutral-200 h-5 w-5 flex-shrink-0" />,
    },
  ];

  const handleCreateGroup = () => {
    console.log("Create new group");
    // Implement group creation logic here
  };

  return (
    <Sidebar>
      <SidebarContent className="justify-between gap-10">
        <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
          {/* Logo */}
          <div className="mb-6">
            {open ? <Logo /> : <LogoIcon />}
          </div>
          
          {/* Main Navigation */}
          <div className="mb-6">
            {open && (
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-2">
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
                />
              ))}
            </div>
          </div>
          
          {/* Groups Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              {open && (
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2">
                  GROUPS
                </div>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-6 w-6 text-gray-500 hover:text-indigo-600 transition-colors rounded-md hover:bg-gray-100 ${!open ? 'mx-auto' : ''}`}
                    onClick={handleCreateGroup}
                  >
                    <Plus size={16} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Create new group
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="flex flex-col gap-2">
              {groups.map(group => (
                <div key={group.id} className="flex items-center group relative">
                  {!open ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button 
                          onClick={() => setSelectedGroup(group.id)}
                          className={`flex items-center justify-center gap-2 py-2 px-2 rounded-md w-full ${
                            selectedGroup === group.id 
                              ? 'bg-gray-100 text-indigo-600 font-medium'
                              : 'text-gray-700 hover:bg-gray-100 hover:text-indigo-600'
                          } transition-colors`}
                        >
                          <FolderClosed className="h-4 w-4 flex-shrink-0" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right">{group.name}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <button 
                      onClick={() => setSelectedGroup(group.id)}
                      className={`flex items-center gap-2 py-2 px-2 rounded-md w-full ${
                        selectedGroup === group.id 
                          ? 'bg-gray-100 text-indigo-600 font-medium'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-indigo-600'
                      } transition-colors`}
                    >
                      <FolderClosed className="h-4 w-4 flex-shrink-0" />
                      <span className={`text-sm transition-all duration-150 ${
                        selectedGroup === group.id ? 'text-indigo-600' : ''
                      }`}>
                        {group.name}
                      </span>
                    </button>
                  )}
                </div>
              ))}
              
              {groups.length === 0 && open && (
                <div className="text-sm text-gray-500 px-2 py-2">
                  No groups created yet
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* User Profile Section */}
        <div className="border-t border-gray-200 pt-4 mt-4">
          <div className="flex items-center gap-2 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold">
              {profile?.first_name?.[0]}{profile?.last_name?.[0]}
            </div>
            {open && (
              <div className="flex flex-col">
                <p className="text-sm font-medium text-gray-800">{profile?.first_name} {profile?.last_name}</p>
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                  {profile?.user_type === 'student' ? 'Student' : 'Professional'}
                </span>
              </div>
            )}
          </div>
        </div>
      </SidebarContent>
    </Sidebar>
  );
};

// Create a wrapper component that provides the SidebarProvider context
const MainSidebar = (props: MainSidebarProps) => {
  return (
    <SidebarProvider>
      <MainSidebarContent {...props} />
    </SidebarProvider>
  );
};

export default MainSidebar;
