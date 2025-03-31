
export type Theme = 'light' | 'dark';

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
  }
};

export const applyTheme = (theme: Theme): void => {
  if (typeof window !== 'undefined' && window.document) {
    const root = window.document.documentElement;
    
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
};
