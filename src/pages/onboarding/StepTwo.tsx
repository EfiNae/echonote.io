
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
      onFormDataChange({
        aiPreferences: currentPreferences.filter((p) => p !== preference),
      });
    } else if (currentPreferences.length < 2) {
      onFormDataChange({
        aiPreferences: [...currentPreferences, preference],
      });
    } else {
      toast({
        title: "Maximum selections reached",
        description: "You can only select up to 2 AI assistant preferences",
      });
    }
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto px-4">
      <h2 className="text-2xl font-bold text-center mb-6">Tell us more about yourself</h2>
      <div className="space-y-6">
        <div className="space-y-3">
          <Label htmlFor="field" className="text-base">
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
            onChange={(e) => onFormDataChange({ field: e.target.value })}
            className="w-full"
          />
        </div>
        <div className="space-y-3">
          <Label htmlFor="topics" className="text-base">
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
            onChange={(e) => onFormDataChange({ topics: e.target.value })}
            className="w-full"
          />
        </div>
        <div className="space-y-3">
          <Label className="text-base block mb-2">
            How should your AI assistant help you? (Choose up to 2)
          </Label>
          <div className="grid gap-3">
            {getContextualQuestions().map((question) => (
              <Button
                key={question.id}
                type="button"
                variant="outline"
                onClick={() => handlePreferenceClick(question.text)}
                className={`w-full h-auto min-h-[3rem] px-4 py-3 text-left justify-between items-center text-base whitespace-normal ${
                  formData.aiPreferences.includes(question.text)
                    ? "border-primary border-2"
                    : ""
                }`}
              >
                <span className="mr-2">{question.text}</span>
                <ChevronDown className="h-4 w-4 flex-shrink-0" />
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex justify-between pt-6">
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
