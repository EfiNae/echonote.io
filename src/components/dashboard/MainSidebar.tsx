
import React from 'react';
import { useLocation } from 'react-router-dom';
import { Group } from '@/types/notes';
import { 
  Sidebar, 
  SidebarBody, 
  Logo, 
  SidebarLink,
  useSidebar
} from '@/components/ui/sidebar';
import { Home, MessageSquare, Bookmark, Settings, Plus, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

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
  const { open, animate } = useSidebar();
  
  // Main navigation links
  const mainLinks = [
    { label: "Dashboard", href: "/", icon: <Home className="h-5 w-5" /> },
    { label: "Brainstorming", href: "/brainstorming", icon: <MessageSquare className="h-5 w-5" /> },
    { label: "Saved", href: "/saved", icon: <Bookmark className="h-5 w-5" /> },
    { label: "Settings", href: "/settings", icon: <Settings className="h-5 w-5" /> },
  ];
  
  return (
    <Sidebar>
      <SidebarBody className="flex flex-col py-0">
        <div className="p-4 border-b border-gray-200">
          <Logo />
        </div>
        
        <div className="flex-1 overflow-y-auto py-4">
          <AnimatePresence mode="wait">
            {(animate ? open : true) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-2 mb-6"
              >
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">MAIN</h2>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="px-2 space-y-1 mb-6">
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
          
          <AnimatePresence mode="wait">
            {(animate ? open : true) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-2 mb-2"
              >
                <div className="flex items-center justify-between mb-1 px-2">
                  <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">GROUPS</h2>
                  <button className="text-gray-500 hover:text-indigo-600 transition-colors">
                    <Plus size={16} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="px-2 space-y-1">
            {groups.map(group => (
              <div key={group.id} className="relative">
                <button 
                  onClick={() => setSelectedGroup(group.id)}
                  className={`flex items-center w-full p-2 rounded-lg transition-all ${
                    selectedGroup === group.id 
                      ? 'bg-gray-200 text-gray-900 font-medium' 
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className={`w-3 h-3 rounded-full ${group.color}`}></div>
                  <AnimatePresence mode="wait">
                    {(animate ? open : true) && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.2 }}
                        className="ml-3 overflow-hidden text-sm whitespace-nowrap"
                      >
                        {group.name}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            ))}
          </div>
        </div>
        
        <div className="p-4 border-t border-gray-200 mt-auto">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold shadow-sm">
              {profile?.first_name?.[0]}{profile?.last_name?.[0]}
            </div>
            <AnimatePresence mode="wait">
              {(animate ? open : true) && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.2 }}
                  className="ml-3 overflow-hidden"
                >
                  <p className="text-sm font-medium text-gray-800">{profile?.first_name} {profile?.last_name}</p>
                  <div className="flex items-center">
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                      {profile?.user_type === 'student' ? 'Student' : 'Professional'}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </SidebarBody>
    </Sidebar>
  );
};

export default MainSidebar;
