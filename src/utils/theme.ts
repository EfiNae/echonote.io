
export type Theme = 'light' | 'dark';

// Apply theme immediately without waiting for React to re-render
const applyThemeToDOM = (theme: Theme): void => {
  if (typeof window !== 'undefined' && window.document) {
    const root = window.document.documentElement;
    
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
};

export const getSystemTheme = (): Theme => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

export const getStoredTheme = (): Theme | null => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const theme = localStorage.getItem('theme') as Theme;
    return theme || null;
  }
  return null;
};

export const storeTheme = (theme: Theme): void => {
  if (typeof window !== 'undefined' && window.localStorage) {
    localStorage.setItem('theme', theme);
    // Apply theme change directly to DOM for immediate effect
    applyThemeToDOM(theme);
  }
};

export const applyTheme = (theme: Theme): void => {
  // Apply theme change directly to DOM
  applyThemeToDOM(theme);
};

// Add transition properties to root element for smooth theme transition
export const setupThemeTransitions = (): void => {
  if (typeof window !== 'undefined' && window.document) {
    const root = window.document.documentElement;
    
    // Add transition properties to specific elements that need to change
    root.style.setProperty('--theme-transition', 'background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease');
    
    // Apply transitions to common elements
    const style = document.createElement('style');
    style.textContent = `
      body, .note-card, .sidebar, button, div, h1, h2, h3, h4, h5, h6, p, span {
        transition: var(--theme-transition);
      }
      
      /* Exclude transitions from specific elements that might flicker */
      .no-theme-transition {
        transition: none !important;
      }
    `;
    
    document.head.appendChild(style);
  }
};
