import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { useState } from "react";

interface StepThreeProps {
  workFocus: string;
  techStack: string[];
  onWorkFocusChange: (focus: string) => void;
  onTechStackChange: (stack: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}

const StepThree = ({
  workFocus,
  techStack,
  onWorkFocusChange,
  onTechStackChange,
  onBack,
  onNext,
}: StepThreeProps) => {
  const [customTech, setCustomTech] = useState("");

  const techCategories = {
    Frontend: ["React", "Vue", "Angular", "Svelte", "Next.js"],
    Backend: ["Node.js", "Python", "Go", "Java", "Ruby", ".NET"],
    Database: ["PostgreSQL", "MongoDB", "MySQL", "Redis", "Elasticsearch"],
    Cloud: ["AWS", "Azure", "GCP", "Vercel", "Netlify"],
    DevOps: ["Docker", "Kubernetes", "CI/CD", "Terraform", "Jenkins"],
    Other: ["TypeScript", "GraphQL", "REST API", "Git", "Linux"],
  };

  const handleTechToggle = (tech: string) => {
    if (techStack.includes(tech)) {
      onTechStackChange(techStack.filter((t) => t !== tech));
    } else {
      onTechStackChange([...techStack, tech]);
    }
  };

  const handleAddCustomTech = () => {
    if (customTech.trim() && !techStack.includes(customTech.trim())) {
      onTechStackChange([...techStack, customTech.trim()]);
      setCustomTech("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddCustomTech();
    }
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto px-4 py-4">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Your Work & Tech Stack</h2>
        <p className="text-muted-foreground">
          Tell us about your technical focus
        </p>
      </div>

      {/* Work Focus */}
      <div className="space-y-3">
        <div>
          <Label htmlFor="workFocus" className="text-base font-semibold">
            What do you primarily work on?
          </Label>
          <p className="text-sm text-muted-foreground mt-1">
            Describe your main responsibilities and focus areas
          </p>
        </div>
        <Textarea
          id="workFocus"
          placeholder="e.g., Building frontend interfaces with React, designing APIs, database optimization, infrastructure as code, mobile app development..."
          value={workFocus}
          onChange={(e) => onWorkFocusChange(e.target.value)}
          className="w-full min-h-[100px] resize-none"
          rows={4}
        />
        <p className="text-xs text-muted-foreground">
          {workFocus.length}/200 characters (minimum 20)
        </p>
      </div>

      {/* Tech Stack */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">
            What technologies do you use?
          </Label>
          <p className="text-sm text-muted-foreground mt-1">
            Select all that apply (at least 1-2)
          </p>
        </div>

        {/* Selected Technologies */}
        {techStack.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg">
            {techStack.map((tech) => (
              <Badge
                key={tech}
                variant="secondary"
                className="px-3 py-1 text-sm cursor-pointer hover:bg-destructive/20"
                onClick={() => handleTechToggle(tech)}
              >
                {tech}
                <X className="ml-1 h-3 w-3" />
              </Badge>
            ))}
          </div>
        )}

        {/* Tech Categories */}
        <div className="space-y-4">
          {Object.entries(techCategories).map(([category, techs]) => (
            <div key={category}>
              <Label className="text-sm text-muted-foreground mb-2 block">
                {category}
              </Label>
              <div className="flex flex-wrap gap-2">
                {techs.map((tech) => (
                  <Button
                    key={tech}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleTechToggle(tech)}
                    className={`text-xs ${
                      techStack.includes(tech)
                        ? "border-primary border-2 bg-primary/5"
                        : ""
                    }`}
                  >
                    {tech}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Custom Tech Input */}
        <div className="space-y-2">
          <Label htmlFor="customTech" className="text-sm">
            Add custom technology
          </Label>
          <div className="flex gap-2">
            <Input
              id="customTech"
              placeholder="e.g., Flutter, Rust, FastAPI"
              value={customTech}
              onChange={(e) => setCustomTech(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleAddCustomTech}
              disabled={!customTech.trim()}
            >
              Add
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button
          onClick={onNext}
          disabled={workFocus.length < 20 || techStack.length < 1}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default StepThree;
