
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { User, Briefcase, ChevronDown } from "lucide-react";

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
      
      // Redirect to index page after successful update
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

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-center">What best describes you?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Button
                variant="outline"
                className={`h-32 flex-col ${
                  formData.userType === "student" ? "border-primary" : ""
                }`}
                onClick={() => handleUserTypeSelect("student")}
              >
                <User className="w-8 h-8 mb-2" />
                <span>I'm a student 🎓</span>
              </Button>
              <Button
                variant="outline"
                className={`h-32 flex-col ${
                  formData.userType === "professional" ? "border-primary" : ""
                }`}
                onClick={() => handleUserTypeSelect("professional")}
              >
                <Briefcase className="w-8 h-8 mb-2" />
                <span>I'm a working professional 💼</span>
              </Button>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-center">Tell us more about yourself</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="field">
                  {formData.userType === "student"
                    ? "What is your field of study?"
                    : "What is your field of work?"}
                </Label>
                <Input
                  id="field"
                  placeholder={
                    formData.userType === "student"
                      ? "e.g., Business, Economics, Computer Science"
                      : "e.g., Product Management, Software Development"
                  }
                  value={formData.field}
                  onChange={(e) =>
                    setFormData({ ...formData, field: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="topics">
                  {formData.userType === "student"
                    ? "What topics are discussed in your classes?"
                    : "What are the main topics in your meetings?"}
                </Label>
                <Input
                  id="topics"
                  placeholder={
                    formData.userType === "student"
                      ? "e.g., Marketing strategies, Consumer psychology"
                      : "e.g., Project deadlines, Performance metrics"
                  }
                  value={formData.topics}
                  onChange={(e) =>
                    setFormData({ ...formData, topics: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>How should your AI assistant help you?</Label>
                <div className="space-y-2">
                  {[
                    "Answer questions related to my field",
                    "Help me structure thoughts & brainstorm ideas",
                    "Suggest improvements to my notes",
                    "Summarize key points from my meetings/classes",
                  ].map((preference) => (
                    <div
                      key={preference}
                      className="flex items-center space-x-2"
                      onClick={() => {
                        const newPreferences = formData.aiPreferences.includes(preference)
                          ? formData.aiPreferences.filter((p) => p !== preference)
                          : [...formData.aiPreferences, preference];
                        setFormData({ ...formData, aiPreferences: newPreferences });
                      }}
                    >
                      <Button
                        type="button"
                        variant="outline"
                        className={`w-full justify-between ${
                          formData.aiPreferences.includes(preference)
                            ? "border-primary"
                            : ""
                        }`}
                      >
                        {preference}
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? "Saving..." : "Complete Setup"}
              </Button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg space-y-8 bg-card p-6 rounded-lg shadow-lg"
      >
        <div className="relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-muted">
            <motion.div
              className="absolute top-0 left-0 h-full bg-primary"
              initial={{ width: "50%" }}
              animate={{ width: step === 1 ? "50%" : "100%" }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
        {renderStep()}
      </motion.div>
    </div>
  );
};

export default Onboarding;
