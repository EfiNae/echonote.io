
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronDown } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface StepTwoProps {
  formData: {
    userType: string;
    field: string;
    topics: string;
    aiPreferences: string[];
  };
  onFormDataChange: (data: Partial<{
    field: string;
    topics: string;
    aiPreferences: string[];
  }>) => void;
  onBack: () => void;
  onSubmit: () => void;
  loading: boolean;
}

const StepTwo = ({
  formData,
  onFormDataChange,
  onBack,
  onSubmit,
  loading,
}: StepTwoProps) => {
  const getContextualQuestions = () => [
    {
      id: "expert-answers",
      text: `Provide expert-level answers to questions in my ${
        formData.userType === "student" ? "field of study" : "field of work"
      }`,
    },
    {
      id: "brainstorm",
      text: `Assist me in brainstorming and organizing ideas for my ${
        formData.userType === "student" ? "studies" : "work"
      }`,
    },
    {
      id: "enhance-notes",
      text: "Enhance my notes by making them clearer, better structured, and more concise",
    },
    {
      id: "summarize",
      text: `Summarize key points from my ${
        formData.userType === "student" ? "classes" : "meetings"
      } with structured takeaways and action items`,
    },
  ];

  const handlePreferenceClick = (preference: string) => {
    const currentPreferences = formData.aiPreferences;
    if (currentPreferences.includes(preference)) {
      // Remove the preference if it's already selected
      onFormDataChange({
        aiPreferences: currentPreferences.filter((p) => p !== preference),
      });
    } else if (currentPreferences.length < 2) {
      // Add the preference only if less than 2 are selected
      onFormDataChange({
        aiPreferences: [...currentPreferences, preference],
      });
    } else {
      // Show toast message if trying to select more than 2
      toast({
        title: "Maximum selections reached",
        description: "You can only select up to 2 AI assistant preferences",
      });
    }
  };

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
              onFormDataChange({ field: e.target.value })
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
              onFormDataChange({ topics: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <Label>How should your AI assistant help you? (Choose up to 2)</Label>
          <div className="space-y-2">
            {getContextualQuestions().map((question) => (
              <div
                key={question.id}
                className="flex items-center space-x-2"
                onClick={() => handlePreferenceClick(question.text)}
              >
                <Button
                  type="button"
                  variant="outline"
                  className={`w-full justify-between ${
                    formData.aiPreferences.includes(question.text)
                      ? "border-primary"
                      : ""
                  }`}
                >
                  {question.text}
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onSubmit} disabled={loading}>
          {loading ? "Saving..." : "Complete Setup"}
        </Button>
      </div>
    </div>
  );
};

export default StepTwo;
