import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { completeOnboarding } from '@/services/profileService';
import ProgressBar from "./onboarding/ProgressBar";
import StepOne from "./onboarding/StepOne";
import StepTwo from "./onboarding/StepTwo";
import StepThree from "./onboarding/StepThree";
import StepFour from "./onboarding/StepFour";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { toast } from "sonner";

const Onboarding = () => {
  const navigate = useNavigate();
  const { session, profile, loading } = useSupabaseAuth();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New B2B professional form data
  const [formData, setFormData] = useState({
    // Step 1: Role & Seniority
    job_role: "",
    seniority_level: "",

    // Step 2: Industry & Company
    industry: "",
    company_size: "",

    // Step 3: Tech Stack & Focus
    work_focus: "",
    tech_stack: [] as string[],

    // Step 4: Team & Collaboration
    team_size: "",
    collaboration_type: [] as string[],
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

  // Step 1 handlers
  const handleJobRoleChange = (role: string) => {
    setFormData({ ...formData, job_role: role });
  };

  const handleSeniorityLevelChange = (level: string) => {
    setFormData({ ...formData, seniority_level: level });
  };

  // Step 2 handlers
  const handleIndustryChange = (industry: string) => {
    setFormData({ ...formData, industry });
  };

  const handleCompanySizeChange = (size: string) => {
    setFormData({ ...formData, company_size: size });
  };

  // Step 3 handlers
  const handleWorkFocusChange = (focus: string) => {
    setFormData({ ...formData, work_focus: focus });
  };

  const handleTechStackChange = (stack: string[]) => {
    setFormData({ ...formData, tech_stack: stack });
  };

  // Step 4 handlers
  const handleTeamSizeChange = (size: string) => {
    setFormData({ ...formData, team_size: size });
  };

  const handleCollaborationTypeChange = (types: string[]) => {
    setFormData({ ...formData, collaboration_type: types });
  };

  const handleAIPreferencesChange = (prefs: string[]) => {
    setFormData({ ...formData, ai_preferences: prefs });
  };

  const handleComplete = async () => {
    if (!session?.user?.id) {
      toast.error("No user session found");
      return;
    }

    try {
      setIsSubmitting(true);
      console.log("Completing B2B professional onboarding with data:", formData);

      await completeOnboarding(session.user.id, formData);

      toast.success("Welcome to EchoNote!");

      // Navigate to dashboard after successful update
      navigate('/');
    } catch (error) {
      console.error("Error completing onboarding:", error);
      toast.error("Failed to complete onboarding. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl mx-auto bg-card p-6 sm:p-8 rounded-lg shadow">
        <ProgressBar currentStep={step} totalSteps={4} />

        {step === 1 && (
          <StepOne
            jobRole={formData.job_role}
            seniorityLevel={formData.seniority_level}
            onJobRoleChange={handleJobRoleChange}
            onSeniorityLevelChange={handleSeniorityLevelChange}
            onNext={handleNext}
          />
        )}

        {step === 2 && (
          <StepTwo
            industry={formData.industry}
            companySize={formData.company_size}
            onIndustryChange={handleIndustryChange}
            onCompanySizeChange={handleCompanySizeChange}
            onBack={handleBack}
            onNext={handleNext}
          />
        )}

        {step === 3 && (
          <StepThree
            workFocus={formData.work_focus}
            techStack={formData.tech_stack}
            onWorkFocusChange={handleWorkFocusChange}
            onTechStackChange={handleTechStackChange}
            onBack={handleBack}
            onNext={handleNext}
          />
        )}

        {step === 4 && (
          <StepFour
            teamSize={formData.team_size}
            collaborationType={formData.collaboration_type}
            aiPreferences={formData.ai_preferences}
            onTeamSizeChange={handleTeamSizeChange}
            onCollaborationTypeChange={handleCollaborationTypeChange}
            onAIPreferencesChange={handleAIPreferencesChange}
            onBack={handleBack}
            onComplete={handleComplete}
          />
        )}
      </div>

      {isSubmitting && (
        <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
          <LoadingSpinner message="Setting up your profile..." />
        </div>
      )}
    </div>
  );
};

export default Onboarding;
