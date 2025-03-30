
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { User, Session } from "@supabase/supabase-js";

interface UserProfile {
  onboarding_completed: boolean;
  user_type?: string;
  field?: string;
  topics?: string;
  ai_preferences?: string[];
}

interface AuthState {
  isLoading: boolean;
  formData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  };
}

export const useSupabaseAuth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
  });

  useEffect(() => {
    console.log("Setting up auth state listener...");
    
    // Set up the auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {
        console.log("Auth state change:", event, currentSession?.user?.email);
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        
        if (currentSession?.user) {
          // Use setTimeout to prevent potential deadlock
          setTimeout(async () => {
            try {
              const { data: profileData } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", currentSession.user.id)
                .maybeSingle();
              
              setProfile(profileData);
              setLoading(false);
            } catch (error) {
              console.error("Error fetching profile:", error);
              setLoading(false);
            }
          }, 0);
        } else {
          setProfile(null);
          setLoading(false);
        }
      }
    );

    // THEN check for initial session
    const checkInitialSession = async () => {
      try {
        console.log("Checking initial session...");
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        console.log("Initial session:", initialSession?.user?.email);
        
        if (!initialSession) {
          console.log("No initial session found");
          setLoading(false);
          return;
        }
        
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        
        if (initialSession?.user) {
          try {
            const { data: profileData } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", initialSession.user.id)
              .maybeSingle();
            
            setProfile(profileData);
          } catch (profileError) {
            console.error("Error fetching initial profile:", profileError);
          }
        }
      } catch (error) {
        console.error("Error checking initial session:", error);
      } finally {
        setLoading(false);
      }
    };

    // Execute initial session check
    checkInitialSession();

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignUp = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            first_name: formData.firstName,
            last_name: formData.lastName,
          },
        },
      });
      
      if (error) throw error;
      
      if (data?.user) {
        toast({
          title: "Account created",
          description: "You've successfully created an account!",
        });
        navigate("/onboarding");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    setIsLoading(true);
    try {
      console.log("Signing in with:", formData.email);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });
      
      if (error) throw error;
      
      console.log("Sign in successful");
      toast({
        title: "Welcome back!",
        description: "You've successfully signed in.",
      });
      
      // Navigate here instead of relying on the auth state change
      // This helps ensure immediate redirect after successful login
      navigate("/");
    } catch (error: any) {
      console.error("Sign in error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      // Clear state after signing out
      setSession(null);
      setUser(null);
      setProfile(null);
      
      navigate("/auth");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error signing out",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (profileData: Partial<UserProfile>) => {
    setIsLoading(true);
    try {
      if (!session) throw new Error("No session found");

      const { error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", session.user.id);

      if (error) throw error;

      // Update local profile state
      setProfile(prev => ({...prev, ...profileData} as UserProfile));

      toast({
        title: "Profile updated successfully!",
        description: "Your preferences have been saved.",
      });
      
      navigate("/");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating profile",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormData = (data: Partial<AuthState["formData"]>) => {
    setFormData(prev => ({ ...prev, ...data }));
  };

  return {
    isLoading,
    loading,
    session,
    user,
    profile,
    formData,
    updateFormData,
    handleSignUp,
    handleSignIn,
    handleGoogleSignIn,
    handleSignOut,
    updateProfile,
  };
};
