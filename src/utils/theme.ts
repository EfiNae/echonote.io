
export type Theme = "light" | "dark";

export const getSystemTheme = (): Theme => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const getStoredTheme = (): Theme | undefined => {
  try {
    if (typeof window === 'undefined') return undefined;
    return localStorage.getItem('theme') as Theme | undefined;
  } catch (error) {
    console.error("Error accessing localStorage:", error);
    return undefined;
  }
};

export const storeTheme = (theme: Theme) => {
  try {
    if (typeof window === 'undefined') return;
    console.log('Storing theme in localStorage:', theme);
    localStorage.setItem('theme', theme);
  } catch (error) {
    console.error("Error accessing localStorage:", error);
  }
};

export const applyTheme = (theme: Theme) => {
  if (typeof window === 'undefined') return;
  
  console.log('Applying theme to document:', theme);
  
  // Set the data-theme attribute
  document.documentElement.setAttribute('data-theme', theme);
  
  // Also set the class for Tailwind dark mode
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
};

export const setupThemeTransitions = () => {
  if (typeof window === 'undefined') return;
  
  console.log('Setting up theme transitions');
  
  // Add a specific class to control when transitions are active
  // This prevents the flash of incorrect theme on page load
  document.documentElement.classList.add('theme-transitions');
  
  // Apply a class to handle smooth transitions for theme changes
  const styleId = 'theme-transition-styles';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .theme-transitions * {
        transition: background-color 0.2s ease-in-out, border-color 0.2s ease-in-out, color 0.2s ease-in-out;
      }
      
      .no-theme-transition * {
        transition: none !important;
      }
    `;
    document.head.appendChild(style);
  }
};
