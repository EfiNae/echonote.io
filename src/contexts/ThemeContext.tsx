
import { createContext, useContext, useEffect, useState } from 'react';
import { Theme, getSystemTheme, getStoredTheme, storeTheme, applyTheme, setupThemeTransitions } from '@/utils/theme';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    // Check if theme is stored in localStorage
    const storedTheme = getStoredTheme();
    
    // Check user system preference if no stored theme
    if (!storedTheme) {
      return getSystemTheme();
    }
    
    return storedTheme;
  });

  // Setup transitions once on mount
  useEffect(() => {
    setupThemeTransitions();
  }, []);

  useEffect(() => {
    // Apply theme to document when component mounts or theme changes
    applyTheme(theme);
    
    // Store the theme in localStorage for persistence
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Set theme with immediate DOM update for faster visual feedback
  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    storeTheme(newTheme);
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
