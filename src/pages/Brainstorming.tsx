
import { useLocation } from 'react-router-dom';
import BrainstormingPageContainer from "@/components/brainstorming/BrainstormingPageContainer";

const Brainstorming = () => {
  const location = useLocation();
  console.log("Brainstorming page rendered with pathname:", location.pathname);
  
  // Always pass resetView=true to ensure we start with a clean slate
  // This will show the empty chat interface when navigating to this page
  return <BrainstormingPageContainer resetView={true} />;
};

export default Brainstorming;
