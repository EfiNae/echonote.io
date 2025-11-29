/* ==========================================================================
   Theme Context
   Provides theme mode (light/dark/system) and preset (sunset/forest/ocean/midnight)
   management throughout the application
   ========================================================================== */

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { ThemeMode, ThemePreset, ThemeContextValue, defaultThemeConfig } from '@/types/theme';
import {
  getStoredThemeMode,
  getStoredThemePreset,
  storeThemeMode,
  storeThemePreset,
  applyTheme,
  applyThemePreset,
  setupThemeTransitions,
  resolveThemeMode,
  onSystemThemeChange,
  // Backward compatibility
  Theme,
} from '@/utils/theme';

// Create context with undefined default (will be provided by ThemeProvider)
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// Backward compatibility type export
export type { Theme };

/**
 * Theme Provider Component
 * Wraps the application to provide theme context
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // State for theme mode (light/dark/system)
  const [mode, setModeState] = useState<ThemeMode>(defaultThemeConfig.mode);
  // State for theme preset (sunset/forest/ocean/midnight)
  const [preset, setPresetState] = useState<ThemePreset>(defaultThemeConfig.preset);
  // Track if component has mounted
  const [mounted, setMounted] = useState(false);

  // Setup transitions on mount
  useEffect(() => {
    setupThemeTransitions();
  }, []);

  // Initialize theme from storage on mount
  useEffect(() => {
    const storedMode = getStoredThemeMode();
    const storedPreset = getStoredThemePreset();

    if (storedMode) {
      setModeState(storedMode);
    }
    if (storedPreset) {
      setPresetState(storedPreset);
    }

    setMounted(true);
  }, []);

  // Apply theme when mode or preset changes
  useEffect(() => {
    if (!mounted) return;

    const resolvedMode = resolveThemeMode(mode);
    applyTheme(resolvedMode, preset);
    storeThemeMode(mode);
  }, [mode, mounted, preset]);

  // Apply preset changes
  useEffect(() => {
    if (!mounted) return;

    applyThemePreset(preset);
    storeThemePreset(preset);
  }, [preset, mounted]);

  // Listen for system theme changes when mode is 'system'
  useEffect(() => {
    if (!mounted || mode !== 'system') return;

    const cleanup = onSystemThemeChange((newSystemTheme) => {
      applyTheme(newSystemTheme, preset);
    });

    return cleanup;
  }, [mode, mounted, preset]);

  // Set theme mode with immediate DOM update
  const setMode = useCallback(
    (newMode: ThemeMode) => {
      const resolvedMode = resolveThemeMode(newMode);
      applyTheme(resolvedMode, preset);
      storeThemeMode(newMode);
      setModeState(newMode);
    },
    [preset]
  );

  // Set theme preset with immediate DOM update
  const setPreset = useCallback((newPreset: ThemePreset) => {
    applyThemePreset(newPreset);
    storeThemePreset(newPreset);
    setPresetState(newPreset);
  }, []);

  // Toggle between light and dark (ignores system)
  const toggleMode = useCallback(() => {
    const currentResolved = resolveThemeMode(mode);
    const newMode: ThemeMode = currentResolved === 'light' ? 'dark' : 'light';
    setMode(newMode);
  }, [mode, setMode]);

  // Compute resolved mode (always light or dark)
  const resolvedMode = useMemo(() => resolveThemeMode(mode), [mode]);

  // Memoize context value
  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolvedMode,
      preset,
      setMode,
      setPreset,
      toggleMode,
    }),
    [mode, resolvedMode, preset, setMode, setPreset, toggleMode]
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

/**
 * Hook to access theme context
 * Must be used within a ThemeProvider
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
}

/**
 * Backward compatibility hook
 * Returns theme in the old format (just light/dark)
 */
export function useThemeLegacy() {
  const { resolvedMode, toggleMode } = useTheme();

  return {
    theme: resolvedMode as Theme,
    setTheme: (theme: Theme) => {
      const { setMode } = useTheme();
      setMode(theme);
    },
    toggleTheme: toggleMode,
  };
}
