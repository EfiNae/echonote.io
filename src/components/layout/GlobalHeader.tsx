
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Only render the theme toggle on pages that aren't the dashboard
  // or the active chat view in brainstorming
  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";
  
  // Don't show when in brainstorming page with an active chat
  const isBrainstormingWithActiveChat = 
    location.pathname === "/brainstorming" && 
    document.querySelector(".flex-1.flex.flex-col.animate-fade-in .chat-messages");
  
  // Don't render on the dashboard page or when there's an active chat in brainstorming
  if (isDashboard || isBrainstormingWithActiveChat) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm">
      <ThemeToggle />
    </div>
  );
};

export default GlobalHeader;
