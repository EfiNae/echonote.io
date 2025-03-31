
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { preloadTheme } from './utils/theme';

// Preload theme before any rendering to prevent flash
preloadTheme();

// Script to apply theme before rendering to prevent flash
const themeScript = `
  (function() {
    try {
      const storedTheme = localStorage.getItem('theme');
      if (storedTheme === 'dark' || (!storedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (err) {}
  })();
`;

// Add script to head
const script = document.createElement('script');
script.textContent = themeScript;
document.head.appendChild(script);

createRoot(document.getElementById("root")!).render(<App />);
