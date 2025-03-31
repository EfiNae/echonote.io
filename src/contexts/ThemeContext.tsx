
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
    // We can't access localStorage during SSR, so we'll initialize with a placeholder
    // and update it in useEffect
    return 'light';
  });

  // Initialize theme on mount
  useEffect(() => {
    console.log('ThemeProvider: initializing theme');
    // Check if theme is stored in localStorage
    const storedTheme = getStoredTheme();
    
    // Check user system preference if no stored theme
    if (!storedTheme) {
      const systemTheme = getSystemTheme();
      console.log('ThemeProvider: no stored theme, using system theme:', systemTheme);
      setThemeState(systemTheme);
    } else {
      console.log('ThemeProvider: using stored theme:', storedTheme);
      setThemeState(storedTheme);
    }
    
    // Setup transitions once on mount
    setupThemeTransitions();
  }, []);

  // Apply theme to document when theme changes
  useEffect(() => {
    console.log('ThemeProvider: applying theme:', theme);
    
    // Apply theme to document
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    // Also apply using the utility function for backwards compatibility
    applyTheme(theme);
    
    // Store the theme in localStorage for persistence
    storeTheme(theme);
  }, [theme]);

  // Set theme with immediate DOM update for faster visual feedback
  const setTheme = (newTheme: Theme) => {
    console.log('ThemeProvider: setTheme called with:', newTheme);
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    console.log('ThemeProvider: toggleTheme called, current theme:', theme);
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
