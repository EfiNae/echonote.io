
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import ProgressBar from "./onboarding/ProgressBar";
import StepOne from "./onboarding/StepOne";
import StepTwo from "./onboarding/StepTwo";
import LoadingSpinner from "@/components/shared/LoadingSpinner";

const Onboarding = () => {
  const navigate = useNavigate();
  const { session, profile, loading, updateProfile } = useSupabaseAuth();
  const [step, setStep] = useState(1);
  const [userData, setUserData] = useState({
    user_type: "",
    field: "",
    topics: "",
    ai_preferences: [] as string[],
  });

  // If no session or onboarding already completed, redirect
  useEffect(() => {
    if (!loading) {
      if (!session) {
        console.log("Onboarding: No session, redirecting to auth");
        navigate("/auth");
      } else if (profile?.onboarding_completed) {
        console.log("Onboarding: Already completed, redirecting to dashboard");
        navigate("/");
      }
    }
  }, [session, profile, loading, navigate]);

  const handleNext = () => {
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleUserTypeChange = (type: string) => {
    setUserData({ ...userData, user_type: type });
  };

  const handleFieldChange = (field: string) => {
    setUserData({ ...userData, field });
  };

  const handleTopicsChange = (topics: string) => {
    setUserData({ ...userData, topics });
  };

  const handleAIPreferencesChange = (preferences: string[]) => {
    setUserData({ ...userData, ai_preferences: preferences });
  };

  const handleComplete = async () => {
    try {
      console.log("Completing onboarding with data:", userData);
      await updateProfile({
        ...userData,
        onboarding_completed: true,
      });
      
      // Navigate to dashboard after successful update
      navigate('/');
    } catch (error) {
      console.error("Error completing onboarding:", error);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-2xl mx-auto bg-card p-8 rounded-lg shadow">
        <ProgressBar currentStep={step} totalSteps={2} />

        {step === 1 && (
          <StepOne
            userType={userData.user_type}
            onUserTypeChange={handleUserTypeChange}
            onNext={handleNext}
          />
        )}

        {step === 2 && (
          <StepTwo
            field={userData.field}
            topics={userData.topics}
            aiPreferences={userData.ai_preferences}
            onFieldChange={handleFieldChange}
            onTopicsChange={handleTopicsChange}
            onAIPreferencesChange={handleAIPreferencesChange}
            onBack={handleBack}
            onComplete={handleComplete}
          />
        )}
      </div>
    </div>
  );
};

export default Onboarding;
