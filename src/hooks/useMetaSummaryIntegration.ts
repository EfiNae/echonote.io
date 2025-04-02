
import { useState, useEffect } from 'react';
import { MetaSummary } from '@/types/meta-summary';
import { 
  addMetaSummaryToChat, 
  removeMetaSummaryFromChat,
  fetchChatMetaSummaries
} from '@/services/metaSummaryIntegrationService';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

export const useMetaSummaryIntegration = (chatId: string | undefined) => {
  const [attachedMetaSummaries, setAttachedMetaSummaries] = useState<MetaSummary[]>([]);
  
  // Load attached meta-summaries when component mounts or chatId changes
  useEffect(() => {
    const loadAttachedMetaSummaries = async () => {
      if (chatId) {
        try {
          const metaSummaries = await fetchChatMetaSummaries(chatId);
          console.log(`Loaded ${metaSummaries.length} attached meta-summaries for chat ${chatId}`);
          setAttachedMetaSummaries(metaSummaries);
        } catch (error) {
          console.error('Error loading attached meta-summaries:', error);
        }
      } else {
        setAttachedMetaSummaries([]);
      }
    };
    
    loadAttachedMetaSummaries();
  }, [chatId]);

  // Mutation for attaching a meta-summary
  const attachMutation = useMutation({
    mutationFn: (metaSummaryId: string) => {
      if (!chatId) throw new Error('No chat ID provided');
      return addMetaSummaryToChat(chatId, metaSummaryId);
    },
    onSuccess: (_, metaSummaryId) => {
      toast({
        title: 'Meta-summary attached',
        description: 'The meta-summary has been added to this chat.',
      });
      
      // Refresh the list of attached meta-summaries
      fetchChatMetaSummaries(chatId!)
        .then(metaSummaries => setAttachedMetaSummaries(metaSummaries))
        .catch(error => console.error('Error refreshing meta-summaries:', error));
    },
    onError: (error) => {
      console.error('Error attaching meta-summary:', error);
      toast({
        title: 'Error',
        description: 'Failed to attach meta-summary to this chat.',
        variant: 'destructive',
      });
    }
  });

  // Mutation for detaching a meta-summary
  const detachMutation = useMutation({
    mutationFn: (metaSummaryId: string) => {
      if (!chatId) throw new Error('No chat ID provided');
      return removeMetaSummaryFromChat(chatId, metaSummaryId);
    },
    onSuccess: (_, metaSummaryId) => {
      // Update the local state immediately
      setAttachedMetaSummaries(prev => 
        prev.filter(ms => ms.id !== metaSummaryId)
      );
      
      toast({
        title: 'Meta-summary detached',
        description: 'The meta-summary has been removed from this chat.',
      });
    },
    onError: (error) => {
      console.error('Error detaching meta-summary:', error);
      toast({
        title: 'Error',
        description: 'Failed to detach meta-summary from this chat.',
        variant: 'destructive',
      });
    }
  });

  return {
    attachedMetaSummaries,
    attachMetaSummary: attachMutation.mutate,
    isAttaching: attachMutation.isPending,
    detachMetaSummary: detachMutation.mutate,
    isDetaching: detachMutation.isPending
  };
};
