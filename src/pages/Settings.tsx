import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getCurrentProfile, updateProfessionalContext } from '@/services/profileService';
import { Sliders, User, Bell, Key, HelpCircle, Moon, Briefcase, X, ChevronDown, ChevronUp } from 'lucide-react';
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast as sonnerToast } from "sonner";

const Settings = () => {
  const { toast } = useToast();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [showProfessionalContext, setShowProfessionalContext] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [customTech, setCustomTech] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: getCurrentProfile,
  });

  // Form state for professional context
  const [formData, setFormData] = useState({
    job_role: "",
    seniority_level: "",
    industry: "",
    company_size: "",
    tech_stack: [] as string[],
    work_focus: "",
    team_size: "",
    collaboration_type: [] as string[],
  });

  // Initialize form data when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        job_role: profile.job_role || "",
        seniority_level: profile.seniority_level || "",
        industry: profile.industry || "",
        company_size: profile.company_size || "",
        tech_stack: profile.tech_stack || [],
        work_focus: profile.work_focus || "",
        team_size: profile.team_size || "",
        collaboration_type: profile.collaboration_type || [],
      });
    }
  }, [profile]);

  // Common options (same as onboarding)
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

  const industries = [
    "SaaS & Cloud Services",
    "FinTech & Banking",
    "E-commerce & Retail",
    "HealthTech",
    "EdTech",
    "Enterprise Software",
    "Gaming",
  ];

  const companySizes = [
    { value: "Startup (1-50 employees)", label: "Startup" },
    { value: "Mid-size (51-500 employees)", label: "Mid-size" },
    { value: "Large (501-5000 employees)", label: "Large" },
    { value: "Enterprise (5000+ employees)", label: "Enterprise" },
  ];

  const teamSizes = [
    "Solo",
    "Small (2-5)",
    "Medium (6-10)",
    "Large (11-20)",
    "Very Large (20+)",
  ];

  const collaborationTypes = [
    "Cross-functional teams",
    "Engineering-only teams",
    "Remote-first environment",
    "Hybrid/office-based",
    "Async communication focus",
  ];

  const techCategories = {
    Frontend: ["React", "Vue", "Angular", "Svelte", "Next.js"],
    Backend: ["Node.js", "Python", "Go", "Java", "Ruby", ".NET"],
    Database: ["PostgreSQL", "MongoDB", "MySQL", "Redis", "Elasticsearch"],
    Cloud: ["AWS", "Azure", "GCP", "Vercel", "Netlify"],
    DevOps: ["Docker", "Kubernetes", "CI/CD", "Terraform", "Jenkins"],
    Other: ["TypeScript", "GraphQL", "REST API", "Git", "Linux"],
  };

  const handleTechToggle = (tech: string) => {
    setIsDirty(true);
    if (formData.tech_stack.includes(tech)) {
      setFormData({
        ...formData,
        tech_stack: formData.tech_stack.filter((t) => t !== tech),
      });
    } else {
      setFormData({
        ...formData,
        tech_stack: [...formData.tech_stack, tech],
      });
    }
  };

  const handleAddCustomTech = () => {
    if (customTech.trim() && !formData.tech_stack.includes(customTech.trim())) {
      setIsDirty(true);
      setFormData({
        ...formData,
        tech_stack: [...formData.tech_stack, customTech.trim()],
      });
      setCustomTech("");
    }
  };

  const handleCollaborationToggle = (type: string) => {
    setIsDirty(true);
    if (formData.collaboration_type.includes(type)) {
      setFormData({
        ...formData,
        collaboration_type: formData.collaboration_type.filter((t) => t !== type),
      });
    } else {
      setFormData({
        ...formData,
        collaboration_type: [...formData.collaboration_type, type],
      });
    }
  };

  const handleSave = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) {
      sonnerToast.error("No user session found");
      return;
    }

    try {
      setIsSaving(true);
      await updateProfessionalContext(session.user.id, formData);

      // Invalidate profile query to refetch updated data
      queryClient.invalidateQueries({ queryKey: ['profile'] });

      sonnerToast.success("Professional context updated successfully");
      setIsDirty(false);
    } catch (error) {
      console.error("Error updating professional context:", error);
      sonnerToast.error("Failed to update professional context");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold text-foreground mb-8">Settings</h1>

        <div className="bg-card shadow-card rounded-card divide-y divide-border">
          {/* Account Section */}
          <div className="p-6">
            <div className="flex items-center">
              <User className="h-6 w-6 text-muted-foreground mr-3" />
              <div>
                <h2 className="text-lg font-medium text-card-foreground">Account</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Manage your account settings and preferences
                </p>
              </div>
            </div>
          </div>

          {/* Professional Context Section - NEW! */}
          <div className="p-6">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowProfessionalContext(!showProfessionalContext)}
            >
              <div className="flex items-center">
                <Briefcase className="h-6 w-6 text-muted-foreground mr-3" />
                <div>
                  <h2 className="text-lg font-medium text-card-foreground">Professional Context</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Update your professional information to improve AI personalization
                  </p>
                </div>
              </div>
              {showProfessionalContext ? (
                <ChevronUp className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              )}
            </div>

            {showProfessionalContext && (
              <div className="mt-6 space-y-6 border-t pt-6">
                {/* Role & Seniority */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">Role & Seniority</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="job_role">Job Role</Label>
                      <Select
                        value={formData.job_role}
                        onValueChange={(value) => {
                          setIsDirty(true);
                          setFormData({ ...formData, job_role: value });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          {commonRoles.map((role) => (
                            <SelectItem key={role} value={role}>
                              {role}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="seniority_level">Seniority Level</Label>
                      <Select
                        value={formData.seniority_level}
                        onValueChange={(value) => {
                          setIsDirty(true);
                          setFormData({ ...formData, seniority_level: value });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your level" />
                        </SelectTrigger>
                        <SelectContent>
                          {seniorityLevels.map((level) => (
                            <SelectItem key={level} value={level}>
                              {level}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Industry & Company */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">Industry & Company</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="industry">Industry</Label>
                      <Select
                        value={formData.industry}
                        onValueChange={(value) => {
                          setIsDirty(true);
                          setFormData({ ...formData, industry: value });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your industry" />
                        </SelectTrigger>
                        <SelectContent>
                          {industries.map((ind) => (
                            <SelectItem key={ind} value={ind}>
                              {ind}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company_size">Company Size</Label>
                      <Select
                        value={formData.company_size}
                        onValueChange={(value) => {
                          setIsDirty(true);
                          setFormData({ ...formData, company_size: value });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select company size" />
                        </SelectTrigger>
                        <SelectContent>
                          {companySizes.map(({ value, label }) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Work Focus */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">Work Focus</h3>
                  <div className="space-y-2">
                    <Label htmlFor="work_focus">What do you primarily work on?</Label>
                    <Textarea
                      id="work_focus"
                      placeholder="e.g., Building frontend interfaces, API design, database optimization..."
                      value={formData.work_focus}
                      onChange={(e) => {
                        setIsDirty(true);
                        setFormData({ ...formData, work_focus: e.target.value });
                      }}
                      className="min-h-[100px] resize-none"
                      rows={4}
                    />
                    <p className="text-xs text-muted-foreground">
                      {formData.work_focus.length}/200 characters
                    </p>
                  </div>
                </div>

                {/* Tech Stack */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">Tech Stack</h3>

                  {/* Selected Technologies */}
                  {formData.tech_stack.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg">
                      {formData.tech_stack.map((tech) => (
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
                  <div className="space-y-3">
                    {Object.entries(techCategories).map(([category, techs]) => (
                      <div key={category}>
                        <Label className="text-xs text-muted-foreground mb-2 block">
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
                                formData.tech_stack.includes(tech)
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
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add custom technology"
                      value={customTech}
                      onChange={(e) => setCustomTech(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomTech();
                        }
                      }}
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

                {/* Team & Collaboration */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">Team & Collaboration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="team_size">Team Size</Label>
                      <Select
                        value={formData.team_size}
                        onValueChange={(value) => {
                          setIsDirty(true);
                          setFormData({ ...formData, team_size: value });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select team size" />
                        </SelectTrigger>
                        <SelectContent>
                          {teamSizes.map((size) => (
                            <SelectItem key={size} value={size}>
                              {size}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Collaboration Style</Label>
                    <div className="grid gap-2">
                      {collaborationTypes.map((type) => (
                        <Button
                          key={type}
                          type="button"
                          variant="outline"
                          onClick={() => handleCollaborationToggle(type)}
                          className={`h-auto py-3 text-left justify-start text-sm ${
                            formData.collaboration_type.includes(type)
                              ? "border-primary border-2 bg-primary/5"
                              : ""
                          }`}
                        >
                          {type}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={handleSave}
                    disabled={!isDirty || isSaving}
                  >
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Appearance Section */}
          <div className="p-6">
            <div className="flex items-center">
              <Moon className="h-6 w-6 text-muted-foreground mr-3" />
              <div>
                <h2 className="text-lg font-medium text-card-foreground">Appearance</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Customize theme and color preferences from the palette icon in the top right
                </p>
              </div>
            </div>
          </div>

          {/* Notifications Section */}
          <div className="p-6">
            <div className="flex items-center">
              <Bell className="h-6 w-6 text-muted-foreground mr-3" />
              <div>
                <h2 className="text-lg font-medium text-card-foreground">Notifications</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose what notifications you receive
                </p>
              </div>
            </div>
          </div>

          {/* Security Section */}
          <div className="p-6">
            <div className="flex items-center">
              <Key className="h-6 w-6 text-muted-foreground mr-3" />
              <div>
                <h2 className="text-lg font-medium text-card-foreground">Security</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Update your security preferences
                </p>
              </div>
            </div>
          </div>

          {/* Preferences Section */}
          <div className="p-6">
            <div className="flex items-center">
              <Sliders className="h-6 w-6 text-muted-foreground mr-3" />
              <div>
                <h2 className="text-lg font-medium text-card-foreground">Preferences</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Set your usage preferences and customize your experience
                </p>
              </div>
            </div>
          </div>

          {/* Help & Support Section */}
          <div className="p-6">
            <div className="flex items-center">
              <HelpCircle className="h-6 w-6 text-muted-foreground mr-3" />
              <div>
                <h2 className="text-lg font-medium text-card-foreground">Help & Support</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Get help with your account
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
