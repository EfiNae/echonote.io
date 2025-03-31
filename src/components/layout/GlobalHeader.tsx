
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Only render the theme toggle on pages that aren't the dashboard
  // since the dashboard already has its own theme toggle
  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";
  
  if (isDashboard) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm">
      <ThemeToggle />
    </div>
  );
};

export default GlobalHeader;
