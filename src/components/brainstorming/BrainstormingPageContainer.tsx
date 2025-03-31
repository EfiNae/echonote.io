
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import MainSidebar from '@/components/dashboard/MainSidebar';
import BrainstormingContent from './BrainstormingContent';

interface BrainstormingPageContainerProps {
  resetView?: boolean;
}

const BrainstormingPageContainer = ({ resetView = false }: BrainstormingPageContainerProps) => {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('all');

  console.log("BrainstormingPageContainer render:", {
    resetView,
    authChecking
  });

  useEffect(() => {
    const checkAuth = async () => {
      console.log("Checking authentication status");
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        console.log("No session found, redirecting to auth");
        navigate("/auth");
      } else {
        console.log("Session found, setting authenticated");
        setIsAuthenticated(true);
      }
      setAuthChecking(false);
    };
    
    checkAuth();
  }, [navigate]);

  // Show loading state while checking authentication
  if (authChecking) {
    console.log("Still checking auth, showing loading state");
    return <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>;
  }

  console.log("Auth check complete, rendering brainstorming interface");
  // Authenticated users will see the brainstorming interface
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Main EchoNote Sidebar */}
      <MainSidebar 
        profile={profile} 
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      <BrainstormingContent resetView={resetView} />
    </div>
  );
};

export default BrainstormingPageContainer;
