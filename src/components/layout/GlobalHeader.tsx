
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Only render the theme toggle on the brainstorming page when no chat is selected
  // This checks if we're on the brainstorming page but there's no chat header
  const isBrainstorming = location.pathname === "/brainstorming";
  const hasActiveChatHeader = document.querySelector("[class*='ChatHeader']");
  
  // Don't render on the dashboard or when there's an active chat
  if (location.pathname === "/" || location.pathname === "/dashboard" || (isBrainstorming && hasActiveChatHeader)) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm">
      <ThemeToggle />
    </div>
  );
};

export default GlobalHeader;
