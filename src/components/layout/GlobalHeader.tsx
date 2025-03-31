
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
  
  // Don't render on the dashboard page
  if (isDashboard) {
    return null;
  }

  // Position the theme toggle differently on the brainstorming page
  const isBrainstorming = location.pathname === "/brainstorming";

  return (
    <div className={`fixed ${isBrainstorming ? 'top-4 left-[300px]' : 'top-4 right-4'} z-50 bg-background/40 backdrop-blur-sm rounded-lg shadow-sm`}>
      <ThemeToggle />
    </div>
  );
};

export default GlobalHeader;
