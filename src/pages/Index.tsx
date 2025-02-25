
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
      if (result?.profile && !result.profile.onboarding_completed) {
        navigate("/onboarding");
      }
    };

    initializeAuth();
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center space-y-6 max-w-3xl mx-auto"
      >
        <span className="inline-block text-sm font-medium text-muted-foreground tracking-wider uppercase">
          Welcome
        </span>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          Start Building Something Amazing
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          This is your blank canvas. A clean slate designed with precision and care,
          ready for your creative vision.
        </p>
        <Button onClick={handleSignOut} variant="outline">
          Sign Out
        </Button>
      </motion.div>
    </div>
  );
};

export default Index;
