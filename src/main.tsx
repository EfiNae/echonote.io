
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Apply initial theme before the app renders to prevent flash
const initialTheme = localStorage.getItem('theme') || 
  (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

if (initialTheme === 'dark') {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.remove('dark');
}

createRoot(document.getElementById("root")!).render(<App />);
