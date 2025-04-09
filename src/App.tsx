
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Settings from "./pages/Settings";
import SharedNote from "./pages/SharedNote";
import Brainstorming from "./pages/Brainstorming";
import BrainstormingChat from "./pages/BrainstormingChat";
import Index from "./pages/Index";
import { useSupabaseAuth } from './hooks/useSupabaseAuth';
import LoadingSpinner from "./components/shared/LoadingSpinner";
import { ThemeProvider } from "./contexts/ThemeContext";
import GlobalHeader from "./components/layout/GlobalHeader";
import MobileNavBar from "./components/mobile/MobileNavBar";
import { useIsMobile } from "./hooks/use-mobile";

// Create QueryClient instance for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 60000, // 1 minute
    },
  },
});

// AuthGuard component to protect routes
const AuthGuard = ({ children }: { children: JSX.Element }) => {
  const { session, loading } = useSupabaseAuth();
  
  if (loading) {
    return <LoadingSpinner message="Checking authentication..." />;
  }
  
  if (!session) {
    console.log("AuthGuard: No session found, redirecting to auth");
    return <Navigate to="/auth" replace />;
  }
  
  return children;
};

const AppContent = () => {
  const isMobile = useIsMobile();
  
  return (
    <>
      <GlobalHeader />
      <Routes>
        <Route 
          path="/" 
          element={
            <AuthGuard>
              <Index />
            </AuthGuard>
          } 
        />
        <Route path="/auth" element={<Auth />} />
        <Route 
          path="/onboarding" 
          element={
            <AuthGuard>
              <Onboarding />
            </AuthGuard>
          } 
        />
        <Route 
          path="/settings" 
          element={
            <AuthGuard>
              <Settings />
            </AuthGuard>
          } 
        />
        <Route path="/shared/:token" element={<SharedNote />} />
        <Route 
          path="/brainstorming" 
          element={
            <AuthGuard>
              <Brainstorming />
            </AuthGuard>
          } 
        />
        {/* New route for individual chats */}
        <Route 
          path="/brainstorming/:chatId" 
          element={
            <AuthGuard>
              <BrainstormingChat />
            </AuthGuard>
          } 
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {isMobile && <MobileNavBar />}
    </>
  );
};

const App = () => (
  <ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
