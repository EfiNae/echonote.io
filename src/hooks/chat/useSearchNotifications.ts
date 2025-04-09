
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';

/**
 * Hook to manage search-related notifications and state
 */
export const useSearchNotifications = () => {
  const [isSearching, setIsSearching] = useState(false);
  
  /**
   * Show search initiated notification
   */
  const notifySearchStarted = () => {
    setIsSearching(true);
    
    toast({
      title: 'Searching the web',
      description: 'Looking for relevant information online...',
      duration: 3000,
    });
  };
  
  /**
   * Show search completed notification based on results
   */
  const notifySearchCompleted = (webSearchUsed: boolean, containsCitations: boolean) => {
    setIsSearching(false);
    
    if (webSearchUsed) {
      toast({
        title: 'Web search completed',
        description: containsCitations 
          ? 'Found relevant information online. Citations included in the response.' 
          : 'Search completed, but limited relevant information was found.',
        duration: 3000,
      });
    } else {
      // If we thought it was a search request but no search was performed
      toast({
        title: 'Search attempted',
        description: 'Could not find specific information online. Answering from existing knowledge.',
        duration: 3000,
      });
    }
  };
  
  /**
   * Show error notification for search
   */
  const notifySearchError = () => {
    setIsSearching(false);
    
    toast({
      title: 'Error',
      description: 'Failed to search the web. Please try again.',
      variant: 'destructive',
      duration: 3000,
    });
  };
  
  return {
    isSearching,
    setIsSearching,
    notifySearchStarted,
    notifySearchCompleted,
    notifySearchError
  };
};
