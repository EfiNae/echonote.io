
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Don't show on dashboard or in brainstorming
  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";
  const isBrainstorming = location.pathname.startsWith("/brainstorming");
  
  // Don't render on the dashboard page or in brainstorming
  if (isDashboard || isBrainstorming) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm">
      <ThemeToggle />
    </div>
  );
};

export default GlobalHeader;
