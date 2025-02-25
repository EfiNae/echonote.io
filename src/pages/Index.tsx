
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/auth");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error signing out",
        description: error.message,
      });
    }
  };

  useEffect(() => {
    const checkUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          navigate("/auth");
          return;
        }

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", session.user.id)
          .single();

        if (error) throw error;

        if (!profile?.onboarding_completed) {
          navigate("/onboarding");
        }
      } catch (error: any) {
        console.error("Error checking user:", error);
        toast({
          variant: "destructive",
          title: "Error checking user status",
          description: error.message,
        });
      }
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!session) {
          navigate("/auth");
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [navigate, toast]);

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
