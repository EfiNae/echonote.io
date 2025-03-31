
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

// Import all our CSS files
import './styles/base.css';
import './styles/animations.css';
import './styles/dark-mode.css';
import './styles/chat.css';
import './styles/brainstorming-dark.css';
import './styles/rtl.css';

import { preloadTheme } from './utils/theme';

// Preload theme before any rendering to prevent flash
preloadTheme();

// Make theme toggle instantaneous by injecting this script before React hydration
const themeScript = `
  (function() {
    try {
      // Mark document as preloading to disable transitions during initial render
      document.documentElement.classList.add('preload');
      
      // Get theme from localStorage or system preference
      const storedTheme = localStorage.getItem('theme');
      if (storedTheme === 'dark' || (!storedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      document.documentElement.setAttribute('data-theme', storedTheme || 'light');
      
      // Remove preload class after a short delay to enable transitions
      setTimeout(() => document.documentElement.classList.remove('preload'), 100);
    } catch (err) {}
  })();
`;

// Add script to head with highest priority
const script = document.createElement('script');
script.textContent = themeScript;
document.head.appendChild(script);

createRoot(document.getElementById("root")!).render(<App />);
