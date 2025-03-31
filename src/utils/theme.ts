
export type Theme = "light" | "dark";

export const getSystemTheme = (): Theme => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const getStoredTheme = (): Theme | undefined => {
  try {
    if (typeof localStorage === 'undefined') return undefined;
    const storedTheme = localStorage.getItem('theme') as Theme | null;
    return storedTheme || undefined;
  } catch (error) {
    console.error("Error accessing localStorage:", error);
    return undefined;
  }
};

export const storeTheme = (theme: Theme) => {
  try {
    localStorage.setItem('theme', theme);
  } catch (error) {
    console.error("Error accessing localStorage:", error);
  }
};

// Apply theme with optimized DOM manipulations for instant visual feedback
export const applyTheme = (theme: Theme) => {
  if (typeof document === 'undefined') return;
  
  // Set theme-specific CSS variable changes before class changes
  // to minimize repaints and improve performance
  const html = document.documentElement;
  
  if (theme === 'dark') {
    // Add class last to ensure transitions happen after CSS vars are set
    requestAnimationFrame(() => {
      html.classList.add('dark');
    });
  } else {
    // Remove class last to ensure transitions happen after CSS vars are set
    requestAnimationFrame(() => {
      html.classList.remove('dark');
    });
  }
  html.setAttribute('data-theme', theme);
};

// Setup optimized transitions that only affect color properties
export const setupThemeTransitions = () => {
  if (typeof document === 'undefined') return;
  
  // Remove any existing theme transition styles
  const existingStyle = document.getElementById('theme-transitions-style');
  if (existingStyle) {
    existingStyle.remove();
  }
  
  // Add a specific class to control when transitions are active
  document.documentElement.classList.add('theme-transitions');
  
  // Apply optimized transitions using will-change for better performance
  const style = document.createElement('style');
  style.id = 'theme-transitions-style';
  style.textContent = `
    .theme-transitions *:not(svg):not(path) {
      transition: background-color 0.15s ease-in-out, 
                  border-color 0.15s ease-in-out, 
                  color 0.15s ease-in-out,
                  box-shadow 0.15s ease-in-out;
      will-change: background-color, border-color, color, box-shadow;
    }
    
    /* Disable transitions during page load */
    .preload * {
      transition: none !important;
    }
  `;
  document.head.appendChild(style);
  
  // Disable the preload class after a short delay
  window.addEventListener('load', () => {
    setTimeout(() => {
      document.documentElement.classList.remove('preload');
    }, 100);
  });
};

// Apply theme instantly before React hydration to prevent flash
export const preloadTheme = () => {
  try {
    // Add preload class to prevent transitions during initial load
    document.documentElement.classList.add('preload');
    
    const storedTheme = localStorage.getItem('theme') as Theme | null;
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const theme = storedTheme || systemTheme;
    
    // Apply theme without transitions for instant effect
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    // Fallback to light theme if any error occurs
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  }
};
