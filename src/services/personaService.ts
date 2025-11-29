import { supabase } from '@/integrations/supabase/client';
import { DBPersona, Persona, dbPersonaToPersona } from '@/types/personas';

/**
 * Fetch all active personas from database
 */
export async function fetchPersonas(): Promise<Persona[]> {
  const { data, error } = await supabase
    .from('personas')
    .select('*')
    .eq('is_active', true)
    .order('display_order');

  if (error) {
    console.error('Error fetching personas:', error);
    throw error;
  }

  return (data as DBPersona[]).map(dbPersonaToPersona);
}

/**
 * Fetch single persona by ID
 */
export async function fetchPersonaById(personaId: string): Promise<Persona | null> {
  const { data, error } = await supabase
    .from('personas')
    .select('*')
    .eq('id', personaId)
    .eq('is_active', true)
    .single();

  if (error) {
    console.error(`Error fetching persona ${personaId}:`, error);
    return null;
  }

  return data ? dbPersonaToPersona(data as DBPersona) : null;
}

/**
 * Get suggestions for a specific persona
 */
export async function getPersonaSuggestions(personaId: string): Promise<string[]> {
  const persona = await fetchPersonaById(personaId);
  return persona?.suggestions || [];
}
