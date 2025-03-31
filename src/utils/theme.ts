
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
  
  // Temporarily disable transitions to prevent flashing
  document.documentElement.classList.add('disable-transitions');
  
  // Preload theme-specific styles before applying them
  // This helps prevent the flash of unstyled content
  if (theme === 'dark') {
    document.documentElement.classList.add('dark-preload');
    setTimeout(() => {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('dark-preload');
    }, 10);
  } else {
    document.documentElement.classList.remove('dark');
  }
  
  document.documentElement.setAttribute('data-theme', theme);
  
  // Re-enable transitions after a very brief delay
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('disable-transitions');
    });
  });
};

// Setup optimized transitions that only affect color properties
export const setupThemeTransitions = () => {
  if (typeof document === 'undefined') return;
  
  // Remove any existing theme transition styles
  const existingStyle = document.getElementById('theme-transitions-style');
  if (existingStyle) {
    existingStyle.remove();
  }
  
  // Add styles for transition control and optimization
  const style = document.createElement('style');
  style.id = 'theme-transitions-style';
  style.textContent = `
    /* Base transition settings for all elements */
    html:not(.disable-transitions) * {
      transition: background-color 0.1s ease-in-out, 
                  border-color 0.1s ease-in-out, 
                  color 0.1s ease-in-out,
                  box-shadow 0.1s ease-in-out;
    }
    
    /* Disable all transitions when changing themes */
    html.disable-transitions * {
      transition: none !important;
    }
    
    /* Dark preload prevents content from being visible during theme switch */
    html.dark-preload {
      background-color: rgb(17, 24, 39) !important;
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
    document.documentElement.classList.add('disable-transitions');
    
    const storedTheme = localStorage.getItem('theme') as Theme | null;
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const theme = storedTheme || systemTheme;
    
    // Apply theme without transitions for instant effect
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.style.backgroundColor = 'rgb(17, 24, 39)';
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.setAttribute('data-theme', theme);
    
    // Remove the disable-transitions class after a short delay
    setTimeout(() => {
      document.documentElement.classList.remove('disable-transitions');
      if (theme === 'dark') {
        document.body.style.backgroundColor = '';
      }
    }, 100);
  } catch (e) {
    // Fallback to light theme if any error occurs
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
  }
};
