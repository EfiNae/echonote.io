import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface StepFourProps {
  teamSize: string;
  collaborationType: string[];
  aiPreferences: string[];
  onTeamSizeChange: (size: string) => void;
  onCollaborationTypeChange: (types: string[]) => void;
  onAIPreferencesChange: (prefs: string[]) => void;
  onBack: () => void;
  onComplete: () => Promise<void>;
}

const StepFour = ({
  teamSize,
  collaborationType,
  aiPreferences,
  onTeamSizeChange,
  onCollaborationTypeChange,
  onAIPreferencesChange,
  onBack,
  onComplete,
}: StepFourProps) => {
  const teamSizes = [
    { value: "Solo", label: "Individual contributor (solo)" },
    { value: "Small (2-5)", label: "Small team (2-5)" },
    { value: "Medium (6-10)", label: "Medium team (6-10)" },
    { value: "Large (11-20)", label: "Large team (11-20)" },
    { value: "Very Large (20+)", label: "Very large team (20+)" },
  ];

  const collaborationTypes = [
    "Cross-functional teams",
    "Engineering-only teams",
    "Remote-first environment",
    "Hybrid/office-based",
    "Async communication focus",
  ];

  const aiPreferenceOptions = [
    "Generate role-specific insights and recommendations",
    "Reference industry best practices and standards",
    "Suggest relevant technologies and tools",
    "Help with team knowledge sharing and documentation",
    "Provide code-specific guidance and examples",
  ];

  const handleCollaborationToggle = (type: string) => {
    if (collaborationType.includes(type)) {
      onCollaborationTypeChange(collaborationType.filter((t) => t !== type));
    } else {
      onCollaborationTypeChange([...collaborationType, type]);
    }
  };

  const handleAIPreferenceToggle = (pref: string) => {
    if (aiPreferences.includes(pref)) {
      onAIPreferencesChange(aiPreferences.filter((p) => p !== pref));
    } else if (aiPreferences.length < 3) {
      onAIPreferencesChange([...aiPreferences, pref]);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto px-4 py-4">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Team & Collaboration</h2>
        <p className="text-muted-foreground">
          Last step - tell us about your team
        </p>
      </div>

      {/* Team Size */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">
          What is your team size? <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Select value={teamSize} onValueChange={onTeamSizeChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select your team size" />
          </SelectTrigger>
          <SelectContent>
            {teamSizes.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Collaboration Type */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">
            How does your team collaborate? <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <p className="text-sm text-muted-foreground mt-1">
            Select all that apply
          </p>
        </div>
        <div className="grid gap-3">
          {collaborationTypes.map((type) => (
            <Button
              key={type}
              type="button"
              variant="outline"
              onClick={() => handleCollaborationToggle(type)}
              className={`h-auto py-3 text-left justify-start ${
                collaborationType.includes(type)
                  ? "border-primary border-2 bg-primary/5"
                  : ""
              }`}
            >
              {type}
            </Button>
          ))}
        </div>
      </div>

      {/* AI Preferences */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">
            How should the AI assistant help you? <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <p className="text-sm text-muted-foreground mt-1">
            Choose up to 3 options
          </p>
        </div>
        <div className="grid gap-3">
          {aiPreferenceOptions.map((pref) => (
            <Button
              key={pref}
              type="button"
              variant="outline"
              onClick={() => handleAIPreferenceToggle(pref)}
              disabled={
                !aiPreferences.includes(pref) && aiPreferences.length >= 3
              }
              className={`h-auto py-3 text-left justify-start text-sm whitespace-normal ${
                aiPreferences.includes(pref)
                  ? "border-primary border-2 bg-primary/5"
                  : ""
              }`}
            >
              {pref}
            </Button>
          ))}
        </div>
        {aiPreferences.length >= 3 && (
          <p className="text-xs text-muted-foreground">
            Maximum 3 preferences selected
          </p>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onComplete}>
          Complete Setup
        </Button>
      </div>
    </div>
  );
};

export default StepFour;
