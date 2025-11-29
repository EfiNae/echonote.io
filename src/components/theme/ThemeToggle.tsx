
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { useEffect, useState, memo } from "react";

// Use memo to prevent unnecessary re-renders
export const ThemeToggle = memo(function ThemeToggle() {
  const { resolvedMode, toggleMode } = useTheme();
  const [mounted, setMounted] = useState(false);

  // After mounting, we have access to the theme
  useEffect(() => {
    setMounted(true);
  }, []);

  // Don't render anything until mounted to avoid hydration mismatch
  if (!mounted) {
    return null;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={toggleMode}
            className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-surface transition-colors"
            aria-label="Toggle theme"
          >
            {resolvedMode === 'light' ? (
              <Moon className="h-[1.2rem] w-[1.2rem]" />
            ) : (
              <Sun className="h-[1.2rem] w-[1.2rem] text-yellow-400" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Toggle {resolvedMode === 'light' ? 'dark' : 'light'} mode</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

export default ThemeToggle;
