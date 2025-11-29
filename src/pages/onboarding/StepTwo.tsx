import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

interface StepTwoProps {
  industry: string;
  companySize: string;
  onIndustryChange: (industry: string) => void;
  onCompanySizeChange: (size: string) => void;
  onBack: () => void;
  onNext: () => void;
}

const StepTwo = ({
  industry,
  companySize,
  onIndustryChange,
  onCompanySizeChange,
  onBack,
  onNext,
}: StepTwoProps) => {
  const [showCustomIndustry, setShowCustomIndustry] = useState(false);
  const [customIndustry, setCustomIndustry] = useState("");

  const industries = [
    "SaaS & Cloud Services",
    "FinTech & Banking",
    "E-commerce & Retail",
    "HealthTech",
    "EdTech",
    "Enterprise Software",
    "Gaming",
    "Other",
  ];

  const companySizes = [
    { label: "Startup", description: "1-50 employees" },
    { label: "Mid-size", description: "51-500 employees" },
    { label: "Large", description: "501-5000 employees" },
    { label: "Enterprise", description: "5000+ employees" },
  ];

  const handleIndustrySelect = (selected: string) => {
    if (selected === "Other") {
      setShowCustomIndustry(true);
      onIndustryChange("");
    } else {
      setShowCustomIndustry(false);
      onIndustryChange(selected);
    }
  };

  const handleCustomIndustryChange = (value: string) => {
    setCustomIndustry(value);
    onIndustryChange(value);
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto px-4 py-4">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Your Industry & Company</h2>
        <p className="text-muted-foreground">
          Help us understand your work environment
        </p>
      </div>

      {/* Industry Selection */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">What industry do you work in?</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {industries.map((ind) => (
            <Button
              key={ind}
              type="button"
              variant="outline"
              onClick={() => handleIndustrySelect(ind)}
              className={`h-auto py-4 text-sm ${
                industry === ind ? "border-primary border-2 bg-primary/5" : ""
              }`}
            >
              {ind}
            </Button>
          ))}
        </div>

        {/* Custom Industry Input */}
        {showCustomIndustry && (
          <div className="space-y-2">
            <Label htmlFor="customIndustry" className="text-sm">
              Enter your industry
            </Label>
            <Input
              id="customIndustry"
              placeholder="e.g., Real Estate Tech, AgriTech"
              value={customIndustry}
              onChange={(e) => handleCustomIndustryChange(e.target.value)}
              className="w-full"
            />
          </div>
        )}
      </div>

      {/* Company Size Selection */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">What is your company size?</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {companySizes.map(({ label, description }) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              onClick={() => onCompanySizeChange(`${label} (${description})`)}
              className={`h-auto py-4 flex flex-col items-start text-left ${
                companySize === `${label} (${description})`
                  ? "border-primary border-2 bg-primary/5"
                  : ""
              }`}
            >
              <span className="font-semibold text-sm">{label}</span>
              <span className="text-xs text-muted-foreground">{description}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onNext} disabled={!industry || !companySize}>
          Next
        </Button>
      </div>
    </div>
  );
};

export default StepTwo;
