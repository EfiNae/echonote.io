
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { Sidebar, SidebarBody, Logo, SidebarLink, SidebarProvider } from '@/components/ui/sidebar';
import MainSidebar from '@/components/dashboard/MainSidebar';
import { useGroups } from '@/hooks/useGroups';
import { useProfile } from '@/hooks/useProfile';

const Settings = () => {
  const navigate = useNavigate();
  const { session, profile, loading: authLoading } = useSupabaseAuth();
  const { data: userProfile, isLoading: profileLoading } = useProfile();
  const { data: groups = [], isLoading: groupsLoading } = useGroups();
  const [selectedGroup, setSelectedGroup] = useState('all');

  useEffect(() => {
    if (session && profile && !profile.onboarding_completed) {
      console.log("Settings: Redirecting to onboarding");
      navigate('/onboarding');
    }
  }, [session, profile, navigate]);

  if (authLoading || profileLoading || groupsLoading) {
    return <LoadingSpinner message="Loading settings..." />;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Main sidebar wrapped with SidebarProvider */}
      <SidebarProvider>
        <MainSidebar
          profile={userProfile}
          selectedGroup={selectedGroup}
          groups={groups}
          setSelectedGroup={setSelectedGroup}
        />
      </SidebarProvider>
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-6">
          <h1 className="text-2xl font-bold mb-4">Settings</h1>
          {/* Settings content goes here */}
          <p className="text-gray-500">User settings and preferences will be displayed here.</p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
