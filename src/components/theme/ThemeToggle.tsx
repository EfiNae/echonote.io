
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { useEffect, useRef } from "react";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Log for debugging
  useEffect(() => {
    console.log('ThemeToggle: Current theme is', theme);
  }, [theme]);

  // Add no-transition class briefly when toggling to prevent transition flicker
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    
    const handleClick = () => {
      console.log('ThemeToggle: Button clicked, adding no-theme-transition class');
      document.documentElement.classList.add('no-theme-transition');
      
      // Remove the class after the toggle is complete
      setTimeout(() => {
        console.log('ThemeToggle: Removing no-theme-transition class');
        document.documentElement.classList.remove('no-theme-transition');
      }, 100);
    };
    
    button.addEventListener('click', handleClick);
    return () => button.removeEventListener('click', handleClick);
  }, []);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            ref={buttonRef}
            variant="ghost"
            size="icon"
            onClick={() => {
              console.log('ThemeToggle: Toggle button clicked');
              toggleTheme();
            }}
            className="h-9 w-9 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Sun className="h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:-rotate-0 dark:scale-100 text-yellow-400" />
            <Moon className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:rotate-90 dark:scale-0" />
            <span className="sr-only">Toggle theme</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Toggle {theme === 'light' ? 'dark' : 'light'} mode</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
