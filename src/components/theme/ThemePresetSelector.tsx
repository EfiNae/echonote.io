import { useTheme } from "@/contexts/ThemeContext";
import { ThemePreset } from "@/types/theme";
import { Check } from "lucide-react";

const themePresets: Array<{
  id: ThemePreset;
  name: string;
  description: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}> = [
  {
    id: "sunset",
    name: "Sunset",
    description: "Warm orange, rose & golden",
    colors: {
      primary: "#ea580c",
      secondary: "#f43f5e",
      accent: "#f59e0b",
    },
  },
  {
    id: "forest",
    name: "Forest",
    description: "Sage green, amber & terracotta",
    colors: {
      primary: "#84cc16",
      secondary: "#f59e0b",
      accent: "#ea580c",
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Ocean blue, teal & coral",
    colors: {
      primary: "#0ea5e9",
      secondary: "#14b8a6",
      accent: "#f97316",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "Soft purple, deep blue & cyan",
    colors: {
      primary: "#8b5cf6",
      secondary: "#3b82f6",
      accent: "#06b6d4",
    },
  },
];

export function ThemePresetSelector() {
  const { preset, setPreset } = useTheme();

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium text-card-foreground mb-1">Color Theme</h3>
        <p className="text-xs text-muted-foreground">
          Choose a color scheme for the application
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {themePresets.map((themePreset) => (
          <button
            key={themePreset.id}
            onClick={() => setPreset(themePreset.id)}
            className={`
              relative p-4 rounded-lg border-2 transition-all text-left
              ${
                preset === themePreset.id
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/50 hover:bg-surface"
              }
            `}
          >
            {/* Selected indicator */}
            {preset === themePreset.id && (
              <div className="absolute top-3 right-3">
                <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              </div>
            )}

            {/* Theme info */}
            <div className="mb-3">
              <h4 className="font-medium text-card-foreground mb-1">
                {themePreset.name}
              </h4>
              <p className="text-xs text-muted-foreground">
                {themePreset.description}
              </p>
            </div>

            {/* Color preview */}
            <div className="flex gap-2">
              <div
                className="w-8 h-8 rounded-full border-2 border-background shadow-sm"
                style={{ backgroundColor: themePreset.colors.primary }}
                title="Primary"
              />
              <div
                className="w-8 h-8 rounded-full border-2 border-background shadow-sm"
                style={{ backgroundColor: themePreset.colors.secondary }}
                title="Secondary"
              />
              <div
                className="w-8 h-8 rounded-full border-2 border-background shadow-sm"
                style={{ backgroundColor: themePreset.colors.accent }}
                title="Accent"
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
