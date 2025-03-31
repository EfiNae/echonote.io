
import { createContext, useContext, useEffect, useState } from 'react';
import { Theme, getSystemTheme, getStoredTheme, storeTheme, applyTheme, setupThemeTransitions } from '@/utils/theme';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light'); // Default to light initially
  const [mounted, setMounted] = useState(false);

  // Only run this effect on the client side after mounting
  useEffect(() => {
    // Check if theme is stored in localStorage
    const storedTheme = getStoredTheme();
    
    // Check user system preference if no stored theme
    const initialTheme = storedTheme || getSystemTheme();
    console.log("Initial theme:", initialTheme);
    
    setThemeState(initialTheme);
    setMounted(true);
  }, []);

  // Setup transitions once on mount
  useEffect(() => {
    setupThemeTransitions();
  }, []);

  // Apply theme when it changes or on mount
  useEffect(() => {
    if (!mounted) return;
    
    console.log("Applying theme:", theme);
    applyTheme(theme);
    storeTheme(theme);
  }, [theme, mounted]);

  // Set theme with immediate DOM update for faster visual feedback
  const setTheme = (newTheme: Theme) => {
    console.log("Setting theme to:", newTheme);
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    console.log("Toggling theme to:", newTheme);
    setTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  
  return context;
}
