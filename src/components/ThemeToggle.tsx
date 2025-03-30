
import { useState, useEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  // State to track the current theme
  const [isDarkMode, setIsDarkMode] = useState(false);

  // On mount, check for the user's preferred theme
  useEffect(() => {
    // Check if user previously set a theme preference in local storage
    const storedTheme = localStorage.getItem("theme");
    
    // Check if user has dark mode preference in browser settings
    const userPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    
    // Set initial theme based on storage or system preference
    if (storedTheme === "dark" || (!storedTheme && userPrefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // Toggle between light and dark mode
  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const newValue = !prev;
      
      // Apply the theme to the HTML element
      if (newValue) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }
      
      return newValue;
    });
  };

  return (
    <Button 
      variant="outline" 
      size="icon" 
      onClick={toggleTheme}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
      className="rounded-full bg-transparent border-gray-200 dark:border-gray-700"
    >
      {isDarkMode ? (
        <Sun className="h-[1.2rem] w-[1.2rem] text-amber-500" />
      ) : (
        <Moon className="h-[1.2rem] w-[1.2rem] text-indigo-600" />
      )}
    </Button>
  );
}
