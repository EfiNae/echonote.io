import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

interface StepOneProps {
  jobRole: string;
  seniorityLevel: string;
  onJobRoleChange: (role: string) => void;
  onSeniorityLevelChange: (level: string) => void;
  onNext: () => void;
}

const StepOne = ({
  jobRole,
  seniorityLevel,
  onJobRoleChange,
  onSeniorityLevelChange,
  onNext,
}: StepOneProps) => {
  const [showCustomRole, setShowCustomRole] = useState(false);
  const [customRole, setCustomRole] = useState("");

  const commonRoles = [
    "Software Engineer",
    "Product Manager",
    "Engineering Manager",
    "Tech Lead",
    "DevOps Engineer",
    "Data Engineer",
    "QA Engineer",
    "Designer",
  ];

  const seniorityLevels = [
    "Junior",
    "Mid-level",
    "Senior",
    "Staff/Principal",
    "Lead",
    "Director+",
  ];

  const handleRoleSelect = (role: string) => {
    if (role === "Other") {
      setShowCustomRole(true);
      onJobRoleChange("");
    } else {
      setShowCustomRole(false);
      onJobRoleChange(role);
    }
  };

  const handleCustomRoleChange = (value: string) => {
    setCustomRole(value);
    onJobRoleChange(value);
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto px-4 py-4">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Welcome to EchoNote</h2>
        <p className="text-muted-foreground">
          Let's personalize your experience
        </p>
      </div>

      {/* Job Role Selection */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">What is your role?</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {commonRoles.map((role) => (
            <Button
              key={role}
              type="button"
              variant="outline"
              onClick={() => handleRoleSelect(role)}
              className={`h-auto py-4 text-sm ${
                jobRole === role ? "border-primary border-2 bg-primary/5" : ""
              }`}
            >
              {role}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() => handleRoleSelect("Other")}
            className={`h-auto py-4 text-sm ${
              showCustomRole ? "border-primary border-2 bg-primary/5" : ""
            }`}
          >
            Other
          </Button>
        </div>

        {/* Custom Role Input */}
        {showCustomRole && (
          <div className="space-y-2">
            <Label htmlFor="customRole" className="text-sm">
              Enter your role
            </Label>
            <Input
              id="customRole"
              placeholder="e.g., Solutions Architect, Security Engineer"
              value={customRole}
              onChange={(e) => handleCustomRoleChange(e.target.value)}
              className="w-full"
            />
          </div>
        )}
      </div>

      {/* Seniority Level Selection */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">
          What is your seniority level? <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {seniorityLevels.map((level) => (
            <Button
              key={level}
              type="button"
              variant="outline"
              onClick={() => onSeniorityLevelChange(level)}
              className={`h-auto py-4 text-sm ${
                seniorityLevel === level
                  ? "border-primary border-2 bg-primary/5"
                  : ""
              }`}
            >
              {level}
            </Button>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-end pt-4">
        <Button onClick={onNext} disabled={!jobRole}>
          Next
        </Button>
      </div>
    </div>
  );
};

export default StepOne;
