
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Only render the theme toggle on the main brainstorming page
  const isBrainstormingMainPage = location.pathname === "/brainstorming";
  
  // Don't render if we're not on the main brainstorming page or there's an active chat
  if (!isBrainstormingMainPage || document.querySelector(".chat-messages")) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm">
      <ThemeToggle />
      {children}
    </div>
  );
};

export default GlobalHeader;
