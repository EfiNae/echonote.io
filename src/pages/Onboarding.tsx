
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import StepOne from "./onboarding/StepOne";
import StepTwo from "./onboarding/StepTwo";
import ProgressBar from "./onboarding/ProgressBar";

const Onboarding = () => {
  const navigate = useNavigate();
  const { checkSession, updateProfile } = useSupabaseAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    userType: "",
    field: "",
    topics: "",
    aiPreferences: [] as string[],
  });

  useEffect(() => {
    const initializeAuth = async () => {
      const result = await checkSession();
      if (result?.profile?.onboarding_completed) {
        navigate("/");
      }
    };

    initializeAuth();
  }, []);

  const handleUserTypeSelect = (type: string) => {
    setFormData({ ...formData, userType: type });
    setStep(2);
  };

  const handleFormDataChange = (data: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    await updateProfile({
      user_type: formData.userType,
      field: formData.field,
      topics: formData.topics,
      ai_preferences: formData.aiPreferences,
      onboarding_completed: true,
    });
    setLoading(false);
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
