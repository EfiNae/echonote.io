import { useTheme } from "@/contexts/ThemeContext";
import { ThemePreset } from "@/types/theme";
import { Palette, Check, Sun, Moon, Monitor } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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

export function ThemeDropdown() {
  const { mode, resolvedMode, preset, setMode, setPreset } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-surface transition-colors"
          aria-label="Theme settings"
        >
          <Palette className="h-[1.2rem] w-[1.2rem]" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Theme Presets */}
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

        <DropdownMenuSeparator />
        <DropdownMenuLabel>Mode</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Light/Dark/System Mode */}
        <DropdownMenuItem
          onClick={() => setMode("light")}
          className="cursor-pointer"
        >
          <Sun className="mr-2 h-4 w-4" />
          <span>Light</span>
          {mode === "light" && <Check className="ml-auto h-4 w-4" />}
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => setMode("dark")}
          className="cursor-pointer"
        >
          <Moon className="mr-2 h-4 w-4" />
          <span>Dark</span>
          {mode === "dark" && <Check className="ml-auto h-4 w-4" />}
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => setMode("system")}
          className="cursor-pointer"
        >
          <Monitor className="mr-2 h-4 w-4" />
          <span>System</span>
          {mode === "system" && <Check className="ml-auto h-4 w-4" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
