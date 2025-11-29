/**
 * Persona Service - Database-backed persona management with caching
 *
 * Fetches personas from the 'personas' table with in-memory caching
 * to avoid database hits on every request.
 */

import { adminClient } from '../utils/supabaseClient.ts';

// Types
export type PersonaType =
  | 'general'
  | 'developer'
  | 'analyst'
  | 'product_manager'
  | 'tech_lead'
  | 'decision_maker'
  | 'code_tester'
  | string; // Allow custom personas

export interface Persona {
  id: string;
  name: string;
  icon: string;
  description: string;
  system_prompt_addition: string;
  focus_areas: string[];
  best_practices: string[];
  refiner_keywords: string[];
  is_active: boolean;
  display_order: number;
}

export const DEFAULT_PERSONA = 'general';

// Cache configuration
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
let personasCache: Map<string, Persona> | null = null;
let cacheTimestamp: number = 0;

// Default fallback persona (used if DB fetch fails)
const FALLBACK_GENERAL_PERSONA: Persona = {
  id: 'general',
  name: 'General',
  icon: 'MessageSquare',
  description: 'Proactive assistant that actively helps',
  system_prompt_addition: 'You are a helpful assistant specializing in brainstorming. Help the user organize their thoughts and ideas.',
  focus_areas: ['idea exploration', 'organization', 'creative thinking'],
  best_practices: ['proactive assistance', 'concrete outputs', 'structured planning'],
  refiner_keywords: [],
  is_active: true,
  display_order: 0
};

/**
 * Check if cache is still valid
 */
function isCacheValid(): boolean {
  return personasCache !== null && (Date.now() - cacheTimestamp) < CACHE_TTL_MS;
}

/**
 * Fetch all active personas from database and populate cache
 */
async function refreshCache(): Promise<void> {
  try {
    console.log('Refreshing personas cache from database...');

    const { data, error } = await adminClient
      .from('personas')
      .select('*')
      .eq('is_active', true)
      .order('display_order');

    if (error) {
      console.error('Error fetching personas from database:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.warn('No personas found in database, using fallback');
      personasCache = new Map([[FALLBACK_GENERAL_PERSONA.id, FALLBACK_GENERAL_PERSONA]]);
    } else {
      personasCache = new Map(data.map((p: Persona) => [p.id, p]));
      console.log(`Loaded ${data.length} personas into cache`);
    }

    cacheTimestamp = Date.now();
  } catch (err) {
    console.error('Exception refreshing personas cache:', err);
    // Keep existing cache if refresh fails
    if (!personasCache) {
      personasCache = new Map([[FALLBACK_GENERAL_PERSONA.id, FALLBACK_GENERAL_PERSONA]]);
    }
  }
}

/**
 * Get a persona by ID
 * Falls back to 'general' if not found
 */
export async function getPersona(personaId: string): Promise<Persona> {
  if (!isCacheValid()) {
    await refreshCache();
  }

  const persona = personasCache?.get(personaId);

  if (!persona) {
    console.log(`Persona '${personaId}' not found, falling back to general`);
    return personasCache?.get('general') || FALLBACK_GENERAL_PERSONA;
  }

  return persona;
}

/**
 * Get all active personas
 */
export async function getAllPersonas(): Promise<Persona[]> {
  if (!isCacheValid()) {
    await refreshCache();
  }

  return personasCache ? Array.from(personasCache.values()) : [FALLBACK_GENERAL_PERSONA];
}

/**
 * Get the system prompt addition for a persona
 * Returns empty string for invalid persona
 */
export async function getPersonaSystemPrompt(personaId: string): Promise<string> {
  const persona = await getPersona(personaId);
  return persona.system_prompt_addition || '';
}

/**
 * Get refiner keywords for a persona
 */
export async function getRefinerKeywords(personaId: string): Promise<string[]> {
  const persona = await getPersona(personaId);
  return persona.refiner_keywords || [];
}

/**
 * Validate if a persona ID is valid
 */
export async function isValidPersona(personaId: string): Promise<boolean> {
  if (!isCacheValid()) {
    await refreshCache();
  }
  return personasCache?.has(personaId) || false;
}

/**
 * Force cache refresh (useful for testing or admin operations)
 */
export async function invalidateCache(): Promise<void> {
  personasCache = null;
  cacheTimestamp = 0;
  await refreshCache();
}
