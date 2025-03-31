
import { createContext, useContext, useEffect, useState } from 'react';
import { Theme, getSystemTheme, getStoredTheme, storeTheme, applyTheme, setupThemeTransitions } from '@/utils/theme';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  // Setup transitions once on mount
  useEffect(() => {
    setupThemeTransitions();
  }, []);

  // Only run this effect once on the client side after mounting
  useEffect(() => {
    // Check if theme is stored in localStorage
    const storedTheme = getStoredTheme();
    
    // Check user system preference if no stored theme
    const initialTheme = storedTheme || getSystemTheme();
    
    setThemeState(initialTheme);
    setMounted(true);
  }, []);

  // Apply theme when it changes or on mount
  useEffect(() => {
    if (!mounted) return;
    
    // Apply theme directly to DOM for immediate effect
    applyTheme(theme);
    storeTheme(theme);
  }, [theme, mounted]);

  // Set theme with immediate DOM update for faster visual feedback
  const setTheme = (newTheme: Theme) => {
    // Apply theme immediately to DOM
    applyTheme(newTheme);
    storeTheme(newTheme);
    
    // Then update state for React
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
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
