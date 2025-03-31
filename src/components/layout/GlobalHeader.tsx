
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Only render the theme toggle on specific pages
  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";
  const isBrainstormingMainPage = location.pathname === "/brainstorming" && 
                                !document.querySelector(".chat-messages");
  
  // Don't render on the dashboard page or when there's an active chat in brainstorming
  if (isDashboard || !isBrainstormingMainPage) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm">
      <ThemeToggle />
    </div>
  );
};

export default GlobalHeader;
