
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronDown } from "lucide-react";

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
                  onFormDataChange({ aiPreferences: newPreferences });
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
