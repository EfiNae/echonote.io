/* ==========================================================================
   Theme Types
   Type definitions for the EchoNote theming system
   ========================================================================== */

/**
 * Light/Dark mode preference
 */
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Available theme presets
 */
export type ThemePreset = 'sunset' | 'forest' | 'ocean' | 'midnight';

/**
 * Theme preset configuration
 */
export interface ThemePresetConfig {
  id: ThemePreset;
  name: string;
  description: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

/**
 * Complete theme configuration
 */
export interface ThemeConfig {
  mode: ThemeMode;
  preset: ThemePreset;
}

/**
 * Theme context value type
 */
export interface ThemeContextValue {
  // Current mode (light/dark/system)
  mode: ThemeMode;
  // Resolved mode (always light or dark)
  resolvedMode: 'light' | 'dark';
  // Current theme preset
  preset: ThemePreset;
  // Set mode
  setMode: (mode: ThemeMode) => void;
  // Set preset
  setPreset: (preset: ThemePreset) => void;
  // Toggle between light and dark
  toggleMode: () => void;
}

/**
 * Available theme presets with their configurations
 */
export const themePresets: ThemePresetConfig[] = [
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm, energetic, creative',
    colors: {
      primary: '#EA580C', // Orange
      secondary: '#F472B6', // Rose
      accent: '#F59E0B', // Golden
    },
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Natural, grounded, calming',
    colors: {
      primary: '#568C64', // Sage green
      secondary: '#D9A95B', // Amber
      accent: '#B46246', // Terracotta
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Calm, professional, trustworthy',
    colors: {
      primary: '#0EA5E9', // Ocean blue
      secondary: '#14B8A6', // Teal
      accent: '#FB7185', // Coral
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Focused, modern, tech-forward',
    colors: {
      primary: '#9370DB', // Soft purple
      secondary: '#4F7CF2', // Deep blue
      accent: '#22D3EE', // Cyan
    },
  },
];

/**
 * Default theme configuration
 */
export const defaultThemeConfig: ThemeConfig = {
  mode: 'system',
  preset: 'sunset',
};

/**
 * Storage keys for persistence
 */
export const THEME_STORAGE_KEYS = {
  MODE: 'echonote-theme-mode',
  PRESET: 'echonote-theme-preset',
} as const;
