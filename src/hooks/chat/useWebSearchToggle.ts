import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getWebSearchPreferences } from '@/services/profileService';
import { getChatWebSearchSetting, updateChatWebSearchSetting } from '@/services/brainstormingService';

interface WebSearchToggleResult {
  enabled: boolean;
  isLoading: boolean;
  toggle: () => Promise<void>;
  setChatOverride: (enabled: boolean | null) => Promise<void>;
}

/**
 * Hook to manage web search toggle state for a specific chat
 *
 * Priority order for determining if web search is enabled:
 * 1. Chat-level override (if set)
 * 2. User profile default
 * 3. False (system default)
 *
 * @param chatId - The chat ID to manage web search for
 * @returns enabled state, loading state, and toggle/update functions
 */
export const useWebSearchToggle = (chatId: string): WebSearchToggleResult => {
  const queryClient = useQueryClient();

  // Get user ID from session
  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session;
    }
  });

  const userId = session?.user?.id;

  // Fetch user's profile preferences
  const { data: profilePrefs, isLoading: profileLoading } = useQuery({
    queryKey: ['webSearchPreferences', userId],
    queryFn: () => getWebSearchPreferences(userId!),
    enabled: !!userId,
  });

  // Fetch chat-level override
  const { data: chatOverride, isLoading: chatLoading } = useQuery({
    queryKey: ['chatWebSearchSetting', chatId],
    queryFn: () => getChatWebSearchSetting(chatId),
    enabled: !!chatId,
  });

  // Compute final enabled state
  // Priority: chat override → profile default → false
  const enabled = chatOverride !== null
    ? chatOverride
    : (profilePrefs?.enableByDefault ?? false);

  // Mutation for updating chat override
  const updateChatMutation = useMutation({
    mutationFn: (enabled: boolean | null) => updateChatWebSearchSetting(chatId, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatWebSearchSetting', chatId] });
    },
  });

  // Toggle function - toggles chat override
  const toggle = async () => {
    const newValue = !enabled;
    await updateChatMutation.mutateAsync(newValue);
  };

  // Set chat override directly (useful for resetting to profile default by passing null)
  const setChatOverride = async (enabled: boolean | null) => {
    await updateChatMutation.mutateAsync(enabled);
  };

  return {
    enabled,
    isLoading: profileLoading || chatLoading,
    toggle,
    setChatOverride,
  };
};
