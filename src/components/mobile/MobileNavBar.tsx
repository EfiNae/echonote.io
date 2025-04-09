
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MessageSquare, Settings, Menu } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useTheme } from "@/contexts/ThemeContext";
import MainSidebar from '@/components/dashboard/MainSidebar';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';

const MobileNavBar: React.FC = () => {
  const location = useLocation();
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const [selectedGroup, setSelectedGroup] = React.useState('all');

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-800 border-t dark:border-gray-700 p-1">
      <div className="flex justify-between items-center">
        <Link to="/" className="flex flex-col items-center justify-center p-2 flex-1">
          <Home className={`h-6 w-6 ${location.pathname === '/' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'}`} />
          <span className={`text-xs mt-1 ${location.pathname === '/' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'}`}>Home</span>
        </Link>
        
        <Link to="/brainstorming" className="flex flex-col items-center justify-center p-2 flex-1">
          <MessageSquare className={`h-6 w-6 ${location.pathname.includes('/brainstorming') ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'}`} />
          <span className={`text-xs mt-1 ${location.pathname.includes('/brainstorming') ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'}`}>Brainstorm</span>
        </Link>
        
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" className="flex flex-col items-center justify-center p-2 flex-1">
              <Menu className="h-6 w-6 text-gray-600 dark:text-gray-300" />
              <span className="text-xs mt-1 text-gray-600 dark:text-gray-300">Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[250px] p-0">
            <MainSidebar 
              profile={profile}
              selectedGroup={selectedGroup}
              groups={groups}
              setSelectedGroup={setSelectedGroup}
              isMobileSheet={true}
            />
          </SheetContent>
        </Sheet>
        
        <Link to="/settings" className="flex flex-col items-center justify-center p-2 flex-1">
          <Settings className={`h-6 w-6 ${location.pathname === '/settings' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'}`} />
          <span className={`text-xs mt-1 ${location.pathname === '/settings' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-300'}`}>Settings</span>
        </Link>
      </div>
    </div>
  );
};

export default MobileNavBar;
