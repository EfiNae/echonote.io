
import { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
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
  // Use useCallback to prevent unnecessary rerenders
  const setTheme = useCallback((newTheme: Theme) => {
    // Apply theme immediately to DOM before state update
    applyTheme(newTheme);
    storeTheme(newTheme);
    
    // Then update state for React
    setThemeState(newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  }, [theme, setTheme]);

  // Memoize context value to prevent unnecessary rerenders
  const contextValue = useMemo(() => ({
    theme,
    setTheme,
    toggleTheme
  }), [theme, setTheme, toggleTheme]);

  return (
    <ThemeContext.Provider value={contextValue}>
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
