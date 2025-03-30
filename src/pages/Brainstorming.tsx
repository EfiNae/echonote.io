
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import BrainStormingSidebar from '@/components/brainstorming/BrainStormingSidebar';
import BrainstormingChat from '@/components/brainstorming/BrainstormingChat';
import { useBrainstormingState } from '@/hooks/useBrainstormingState';
import { SidebarProvider } from '@/components/ui/sidebar';

const Brainstorming = () => {
  const navigate = useNavigate();
  const { session, profile, loading: authLoading } = useSupabaseAuth();
  const { 
    selectedProjectId, 
    setSelectedProjectId,
    selectedChatId,
    setSelectedChatId
  } = useBrainstormingState();
  
  useEffect(() => {
    if (session && profile && !profile.onboarding_completed) {
      console.log("Brainstorming: Redirecting to onboarding");
      navigate('/onboarding');
    }
  }, [session, profile, navigate]);

  if (authLoading) {
    return <LoadingSpinner message="Loading brainstorming..." />;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar wrapped with SidebarProvider */}
      <SidebarProvider>
        <BrainStormingSidebar
          selectedProjectId={selectedProjectId}
          setSelectedProjectId={setSelectedProjectId}
          selectedChatId={selectedChatId}
          setSelectedChatId={setSelectedChatId}
        />
      </SidebarProvider>
      
      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <BrainstormingChat 
          selectedProjectId={selectedProjectId}
          selectedChatId={selectedChatId}
        />
      </div>
    </div>
  );
};

export default Brainstorming;
