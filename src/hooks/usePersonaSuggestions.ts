import { useQuery } from '@tanstack/react-query';
import { getPersonaSuggestions } from '@/services/personaService';
import { PersonaType, getPersona } from '@/types/personas';

/**
 * Hook to fetch persona-specific suggestions
 * Falls back to hardcoded suggestions if fetch fails
 */
export function usePersonaSuggestions(personaId: PersonaType) {
  const { data: suggestions, isLoading } = useQuery({
    queryKey: ['persona-suggestions', personaId],
    queryFn: () => getPersonaSuggestions(personaId),
    staleTime: 10 * 60 * 1000, // Cache for 10 minutes
    gcTime: 30 * 60 * 1000,    // Keep in cache for 30 minutes
    retry: 1,
    // Fallback to hardcoded suggestions
    placeholderData: () => {
      const persona = getPersona(personaId);
      return persona.suggestions || [];
    }
  });

  return {
    suggestions: suggestions || [],
    isLoading
  };
}
