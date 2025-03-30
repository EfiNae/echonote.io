
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronDown } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface StepTwoProps {
  field: string;
  topics: string;
  aiPreferences: string[];
  onFieldChange: (field: string) => void;
  onTopicsChange: (topics: string) => void;
  onAIPreferencesChange: (preferences: string[]) => void;
  onBack: () => void;
  onComplete: () => Promise<void>;
}

const StepTwo = ({
  field,
  topics,
  aiPreferences,
  onFieldChange,
  onTopicsChange,
  onAIPreferencesChange,
  onBack,
  onComplete,
}: StepTwoProps) => {
  const getContextualQuestions = () => [
    {
      id: "expert-answers",
      text: "Provide expert-level answers to questions in my field",
    },
    {
      id: "brainstorm",
      text: "Assist me in brainstorming and organizing ideas",
    },
    {
      id: "enhance-notes",
      text: "Enhance my notes by making them clearer and better structured",
    },
    {
      id: "summarize",
      text: "Summarize key points with structured takeaways",
    },
  ];

  const handlePreferenceClick = (preference: string) => {
    if (aiPreferences.includes(preference)) {
      onAIPreferencesChange(aiPreferences.filter((p) => p !== preference));
    } else if (aiPreferences.length < 2) {
      onAIPreferencesChange([...aiPreferences, preference]);
    } else {
      toast({
        title: "Maximum selections reached",
        description: "You can only select up to 2 AI assistant preferences",
      });
    }
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto px-4 py-4">
      <h2 className="text-2xl font-bold text-center mb-6">Tell us more about yourself</h2>
      <div className="space-y-6">
        <div className="space-y-3">
          <Label htmlFor="field" className="text-base">
            What is your field?
          </Label>
          <Input
            id="field"
            placeholder="e.g., Business, Economics, Computer Science"
            value={field}
            onChange={(e) => onFieldChange(e.target.value)}
            className="w-full"
          />
        </div>
        <div className="space-y-3">
          <Label htmlFor="topics" className="text-base">
            What are the main topics you're interested in?
          </Label>
          <Input
            id="topics"
            placeholder="e.g., Marketing strategies, Project management"
            value={topics}
            onChange={(e) => onTopicsChange(e.target.value)}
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
                  aiPreferences.includes(question.text)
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
        <Button 
          onClick={onComplete} 
          disabled={!field || !topics}
        >
          Complete Setup
        </Button>
      </div>
    </div>
  );
};

export default StepTwo;
