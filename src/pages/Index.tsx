
import { useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";

const Index = () => {
  const navigate = useNavigate();
  const { checkSession, handleSignOut } = useSupabaseAuth();

  useEffect(() => {
    const initializeAuth = async () => {
      const result = await checkSession();
      if (result?.session) {
        // Redirect to dashboard if user is authenticated
        navigate("/dashboard");
      } else if (result?.profile && !result.profile.onboarding_completed) {
        navigate("/onboarding");
      }
    };

    initializeAuth();
  }, [navigate, checkSession]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center space-y-6 max-w-3xl mx-auto"
      >
        <span className="inline-block text-sm font-medium text-muted-foreground tracking-wider uppercase">
          Welcome to EchoNote
        </span>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          Smart Meeting & Lecture Notes
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Automatically transcribe, summarize, and organize your meetings and lectures 
          for better productivity and knowledge management.
        </p>
        <div className="flex gap-4 justify-center">
          <Button onClick={() => navigate('/auth')} variant="default">
            Get Started
          </Button>
          <Button onClick={() => navigate('/auth')} variant="outline">
            Sign In
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default Index;
