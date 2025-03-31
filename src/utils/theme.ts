
export type Theme = "light" | "dark";

export const getSystemTheme = (): Theme => {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const getStoredTheme = (): Theme | undefined => {
  try {
    const storedTheme = localStorage.getItem('theme') as Theme | undefined;
    return storedTheme;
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

export const applyTheme = (theme: Theme) => {
  document.documentElement.setAttribute('data-theme', theme);
};

export const setupThemeTransitions = () => {
  // Add a specific class to control when transitions are active
  // This prevents the flash of incorrect theme on page load
  document.documentElement.classList.add('theme-transitions');
  
  // Apply a class to handle smooth transitions for theme changes
  const style = document.createElement('style');
  style.textContent = `
    .theme-transitions * {
      transition: background-color 0.2s ease-in-out, border-color 0.2s ease-in-out, color 0.2s ease-in-out;
    }
  `;
  document.head.appendChild(style);
};
