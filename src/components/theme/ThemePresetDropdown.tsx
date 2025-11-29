import { useTheme } from "@/contexts/ThemeContext";
import { ThemePreset } from "@/types/theme";
import { Palette, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect } from "react";

const themePresets: Array<{
  id: ThemePreset;
  name: string;
  color: string;
}> = [
  { id: "sunset", name: "Sunset", color: "#ea580c" },
  { id: "forest", name: "Forest", color: "#84cc16" },
  { id: "ocean", name: "Ocean", color: "#0ea5e9" },
  { id: "midnight", name: "Midnight", color: "#8b5cf6" },
];

export function ThemePresetDropdown() {
  const { preset, setPreset } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const currentTheme = themePresets.find((t) => t.id === preset);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="h-9 px-3 rounded-md flex items-center gap-2 hover:bg-surface transition-colors border border-border"
          aria-label="Select theme"
        >
          <div
            className="w-4 h-4 rounded-full border border-border"
            style={{ backgroundColor: currentTheme?.color }}
          />
          <span className="text-sm font-medium">{currentTheme?.name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {themePresets.map((themePreset) => (
          <DropdownMenuItem
            key={themePreset.id}
            onClick={() => setPreset(themePreset.id)}
            className="cursor-pointer"
          >
            <div
              className="w-4 h-4 rounded-full mr-2 border border-border"
              style={{ backgroundColor: themePreset.color }}
            />
            <span>{themePreset.name}</span>
            {preset === themePreset.id && (
              <Check className="ml-auto h-4 w-4" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
