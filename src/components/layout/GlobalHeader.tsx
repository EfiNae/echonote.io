
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useLocation } from "react-router-dom";

interface GlobalHeaderProps {
  children?: React.ReactNode;
}

const GlobalHeader = ({ children }: GlobalHeaderProps) => {
  const location = useLocation();
  
  // Only render the theme toggle on the main brainstorming page
  // and not when there are chat messages visible
  const isBrainstormingMainPage = location.pathname === "/brainstorming";
  const hasChatMessages = !!document.querySelector(".chat-messages");
  
  // Don't render if we're in a chat view
  if (!isBrainstormingMainPage || hasChatMessages) {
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
