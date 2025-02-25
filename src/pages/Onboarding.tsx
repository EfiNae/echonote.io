
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import StepOne from "./onboarding/StepOne";
import StepTwo from "./onboarding/StepTwo";
import ProgressBar from "./onboarding/ProgressBar";

const Onboarding = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    userType: "",
    field: "",
    topics: "",
    aiPreferences: [] as string[],
  });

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

        if (profile?.onboarding_completed) {
          navigate("/");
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
  }, [navigate, toast]);

  const handleUserTypeSelect = (type: string) => {
    setFormData({ ...formData, userType: type });
    setStep(2);
  };

  const handleFormDataChange = (data: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session found");

      const { error } = await supabase
        .from("profiles")
        .update({
          user_type: formData.userType,
          field: formData.field,
          topics: formData.topics,
          ai_preferences: formData.aiPreferences,
          onboarding_completed: true,
        })
        .eq("id", session.user.id);

      if (error) throw error;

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
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg space-y-8 bg-card p-6 rounded-lg shadow-lg"
      >
        <ProgressBar step={step} />
        {step === 1 ? (
          <StepOne
            userType={formData.userType}
            onUserTypeSelect={handleUserTypeSelect}
          />
        ) : (
          <StepTwo
            formData={formData}
            onFormDataChange={handleFormDataChange}
            onBack={() => setStep(1)}
            onSubmit={handleSubmit}
            loading={loading}
          />
        )}
      </motion.div>
    </div>
  );
};

export default Onboarding;
