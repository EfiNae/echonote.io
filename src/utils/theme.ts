/* ==========================================================================
   Theme Utilities
   Functions for managing theme state, storage, and DOM manipulation
   ========================================================================== */

import { ThemeMode, ThemePreset, THEME_STORAGE_KEYS, defaultThemeConfig } from '@/types/theme';

// Re-export types for backward compatibility
export type Theme = 'light' | 'dark';

/**
 * Get the system's preferred color scheme
 */
export const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/**
 * Resolve theme mode to actual light/dark value
 */
export const resolveThemeMode = (mode: ThemeMode): 'light' | 'dark' => {
  if (mode === 'system') {
    return getSystemTheme();
  }
  return mode;
};

/**
 * Get stored theme mode from localStorage
 */
export const getStoredThemeMode = (): ThemeMode | undefined => {
  try {
    if (typeof localStorage === 'undefined') return undefined;
    const stored = localStorage.getItem(THEME_STORAGE_KEYS.MODE) as ThemeMode | null;
    if (stored && ['light', 'dark', 'system'].includes(stored)) {
      return stored;
    }
    // Backward compatibility: check old 'theme' key
    const oldTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (oldTheme) {
      // Migrate to new key
      localStorage.setItem(THEME_STORAGE_KEYS.MODE, oldTheme);
      localStorage.removeItem('theme');
      return oldTheme;
    }
    return undefined;
  } catch (error) {
    console.error('Error accessing localStorage:', error);
    return undefined;
  }
};

/**
 * Get stored theme preset from localStorage
 */
export const getStoredThemePreset = (): ThemePreset | undefined => {
  try {
    if (typeof localStorage === 'undefined') return undefined;
    const stored = localStorage.getItem(THEME_STORAGE_KEYS.PRESET) as ThemePreset | null;
    if (stored && ['sunset', 'forest', 'ocean', 'midnight'].includes(stored)) {
      return stored;
    }
    return undefined;
  } catch (error) {
    console.error('Error accessing localStorage:', error);
    return undefined;
  }
};

/**
 * Store theme mode to localStorage
 */
export const storeThemeMode = (mode: ThemeMode): void => {
  try {
    localStorage.setItem(THEME_STORAGE_KEYS.MODE, mode);
  } catch (error) {
    console.error('Error accessing localStorage:', error);
  }
};

/**
 * Store theme preset to localStorage
 */
export const storeThemePreset = (preset: ThemePreset): void => {
  try {
    localStorage.setItem(THEME_STORAGE_KEYS.PRESET, preset);
  } catch (error) {
    console.error('Error accessing localStorage:', error);
  }
};

// Backward compatibility exports
export const getStoredTheme = (): Theme | undefined => {
  const mode = getStoredThemeMode();
  if (mode === 'system') return undefined;
  return mode;
};

export const storeTheme = (theme: Theme): void => {
  storeThemeMode(theme);
};

/**
 * Apply theme mode and preset to the DOM
 * Handles both dark/light class and theme-preset attribute
 */
export const applyTheme = (mode: 'light' | 'dark', preset?: ThemePreset): void => {
  if (typeof document === 'undefined') return;

  // Temporarily disable transitions
  document.documentElement.classList.add('disable-transitions');

  const html = document.documentElement;

  // Apply dark/light mode
  if (mode === 'dark') {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
  html.setAttribute('data-theme', mode);

  // Apply theme preset if provided
  if (preset) {
    html.setAttribute('data-theme-preset', preset);
  }

  // Force style recalculation on critical elements
  const criticalElements = [
    '.chat-messages',
    '[data-radix-scroll-area-viewport]',
    'button',
    '.message-bubble',
    '.bg-white',
    '.card-organic',
  ];

  criticalElements.forEach((selector) => {
    const elements = document.querySelectorAll(selector);
    elements.forEach((el) => {
      if (el instanceof HTMLElement) {
        void el.offsetHeight;
      }
    });
  });

  // Re-enable transitions after brief delay
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('disable-transitions');
    });
  });
};

/**
 * Apply only theme preset (without changing mode)
 */
export const applyThemePreset = (preset: ThemePreset): void => {
  if (typeof document === 'undefined') return;

  document.documentElement.classList.add('disable-transitions');
  document.documentElement.setAttribute('data-theme-preset', preset);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('disable-transitions');
    });
  });
};

/**
 * Setup optimized transitions for theme switching
 */
export const setupThemeTransitions = (): void => {
  if (typeof document === 'undefined') return;

  // Remove existing transition styles
  const existingStyle = document.getElementById('theme-transitions-style');
  if (existingStyle) {
    existingStyle.remove();
  }

  // Add optimized transition styles
  const style = document.createElement('style');
  style.id = 'theme-transitions-style';
  style.textContent = `
    /* Base transition for color properties */
    html:not(.disable-transitions) * {
      transition: background-color var(--duration-fast, 150ms) var(--ease-out, ease-out),
                  border-color var(--duration-fast, 150ms) var(--ease-out, ease-out),
                  color var(--duration-fast, 150ms) var(--ease-out, ease-out),
                  box-shadow var(--duration-fast, 150ms) var(--ease-out, ease-out),
                  fill var(--duration-fast, 150ms) var(--ease-out, ease-out),
                  stroke var(--duration-fast, 150ms) var(--ease-out, ease-out);
    }

    /* Disable transitions during theme change */
    html.disable-transitions * {
      transition: none !important;
    }

    /* Disable during page load */
    .preload * {
      transition: none !important;
    }
  `;
  document.head.appendChild(style);

  // Remove preload class after load
  window.addEventListener('load', () => {
    setTimeout(() => {
      document.documentElement.classList.remove('preload');
    }, 100);
  });
};

/**
 * Preload theme before React hydration to prevent flash
 */
export const preloadTheme = (): void => {
  try {
    // Add classes to prevent transitions during initial load
    document.documentElement.classList.add('preload');
    document.documentElement.classList.add('disable-transitions');

    // Get stored preferences or defaults
    const storedMode = localStorage.getItem(THEME_STORAGE_KEYS.MODE) as ThemeMode | null;
    const storedPreset = localStorage.getItem(THEME_STORAGE_KEYS.PRESET) as ThemePreset | null;

    // Handle backward compatibility
    const legacyTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;

    // Determine mode
    let mode: 'light' | 'dark';
    if (storedMode === 'system' || (!storedMode && !legacyTheme)) {
      mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      mode = (storedMode as 'light' | 'dark') || legacyTheme || 'light';
    }

    // Determine preset
    const preset = storedPreset || defaultThemeConfig.preset;

    // Apply to DOM immediately
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.setAttribute('data-theme-preset', preset);

    // Remove disable-transitions after short delay
    setTimeout(() => {
      document.documentElement.classList.remove('disable-transitions');
    }, 100);
  } catch (e) {
    // Fallback to light mode with default preset
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-theme-preset', defaultThemeConfig.preset);
  }
};

/**
 * Listen for system theme changes
 */
export const onSystemThemeChange = (callback: (theme: 'light' | 'dark') => void): (() => void) => {
  if (typeof window === 'undefined') return () => {};

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const handler = (e: MediaQueryListEvent) => {
    callback(e.matches ? 'dark' : 'light');
  };

  mediaQuery.addEventListener('change', handler);

  return () => {
    mediaQuery.removeEventListener('change', handler);
  };
};
