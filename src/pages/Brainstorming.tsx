
import { useLocation } from 'react-router-dom';
import BrainstormingPageContainer from "@/components/brainstorming/BrainstormingPageContainer";

const Brainstorming = () => {
  const location = useLocation();
  
  // Pass a resetView prop to BrainstormingPageContainer
  // This will be true when directly navigating to the page
  return <BrainstormingPageContainer resetView={true} />;
};

export default Brainstorming;
