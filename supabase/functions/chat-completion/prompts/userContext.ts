/**
 * User Context Builder
 *
 * Fetches user profile data from the database and builds
 * a context string to enhance the system prompt with user-specific information.
 */

import { adminClient } from '../utils/supabaseClient.ts';

interface UserProfile {
  // New B2B professional fields
  job_role: string | null;
  seniority_level: string | null;
  industry: string | null;
  company_size: string | null;
  tech_stack: string[] | null;
  work_focus: string | null;
  team_size: string | null;
  collaboration_type: string[] | null;
  // Legacy fields (kept for backward compatibility)
  user_type: string | null;
  field: string | null;
  topics: string | null;
  ai_preferences: string[] | null;
  user_context: string | null;
  first_name: string | null;
}

/**
 * Fetch user profile from the database
 */
async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    console.log(`[UserContext] Fetching profile for userId: ${userId}`);
    const { data, error } = await adminClient
      .from('profiles')
      .select(`
        job_role,
        seniority_level,
        industry,
        company_size,
        tech_stack,
        work_focus,
        team_size,
        collaboration_type,
        user_type,
        field,
        topics,
        ai_preferences,
        user_context,
        first_name
      `)
      .eq('id', userId)
      .single();

    if (error) {
      console.error('[UserContext] Error fetching user profile:', error);
      return null;
    }

    console.log(`[UserContext] Profile fetched successfully:`, {
      job_role: data?.job_role,
      seniority_level: data?.seniority_level,
      tech_stack: data?.tech_stack,
      industry: data?.industry,
      work_focus: data?.work_focus
    });

    return data;
  } catch (error) {
    console.error('[UserContext] Exception fetching user profile:', error);
    return null;
  }
}

/**
 * Build a context string from user profile data
 * Returns empty string if no meaningful context is available
 */
export async function getUserContextPrompt(userId: string): Promise<string> {
  console.log(`[UserContext] getUserContextPrompt called with userId: ${userId || 'null'}`);

  if (!userId) {
    console.log('[UserContext] No userId provided for user context');
    return '';
  }

  const profile = await fetchUserProfile(userId);

  if (!profile) {
    console.log('[UserContext] No profile found for user context');
    return '';
  }

  console.log(`[UserContext] Building context from profile...`);
  const contextParts: string[] = [];

  // Build professional identity (prioritize new B2B fields)
  if (profile.job_role && profile.seniority_level) {
    contextParts.push(`Professional Role: ${profile.seniority_level} ${profile.job_role}`);
  } else if (profile.job_role) {
    contextParts.push(`Professional Role: ${profile.job_role}`);
  } else if (profile.user_type) {
    // Fallback to legacy field for backward compatibility
    const typeLabel = profile.user_type === 'student' ? 'Student' : 'Professional';
    contextParts.push(`Role: ${typeLabel}`);
  }

  // Industry and company context
  if (profile.industry) {
    contextParts.push(`Industry: ${profile.industry}`);
  } else if (profile.field) {
    // Fallback to legacy field
    contextParts.push(`Field: ${profile.field}`);
  }

  if (profile.company_size) {
    contextParts.push(`Company Size: ${profile.company_size}`);
  }

  // Technical focus
  if (profile.work_focus) {
    contextParts.push(`Primary Work Focus: ${profile.work_focus}`);
  } else if (profile.topics) {
    // Fallback to legacy field
    contextParts.push(`Interests: ${profile.topics}`);
  }

  // Tech stack (highly valuable for AI personalization)
  if (profile.tech_stack && profile.tech_stack.length > 0) {
    contextParts.push(`Tech Stack: ${profile.tech_stack.join(', ')}`);
  }

  // Team collaboration context
  if (profile.team_size) {
    contextParts.push(`Team Size: ${profile.team_size}`);
  }

  if (profile.collaboration_type && Array.isArray(profile.collaboration_type) && profile.collaboration_type.length > 0) {
    contextParts.push(`Collaboration Style: ${profile.collaboration_type.join(', ')}`);
  }

  // AI preferences
  if (profile.ai_preferences && profile.ai_preferences.length > 0) {
    contextParts.push(`AI Assistance Preferences: ${profile.ai_preferences.join(', ')}`);
  }

  // Custom context
  if (profile.user_context) {
    contextParts.push(`Additional Context: ${profile.user_context}`);
  }

  // If no context parts, return empty string
  if (contextParts.length === 0) {
    console.log('[UserContext] User profile exists but has no meaningful context');
    return '';
  }

  // Build the enhanced context block for B2B professionals
  const contextBlock = `
=== USER'S PROFESSIONAL PROFILE ===
${contextParts.join('\n')}
===

⚠️ CRITICAL INSTRUCTIONS - YOU MUST FOLLOW THESE:

1. **When asked about the user's role, tech stack, or programming languages:**
   - ALWAYS reference the exact information from the profile above
   - DO NOT say you don't have this information - it is provided above
   - Example: If asked "what languages do I use?", list the exact languages from "Tech Stack" above

2. **When asked "what is my role?" or similar:**
   - State the exact "Professional Role" shown above
   - Include seniority level and job title

3. **Tailor ALL technical responses to match:**
   - The user's seniority level (adjust complexity accordingly)
   - Their specific tech stack (use relevant examples from their stack)
   - Their industry context and work focus

4. **Always assume the user is a busy professional:**
   - Keep responses concise and actionable
   - Provide role-specific insights (engineering vs product vs leadership)
   - Reference their collaboration style and team size when relevant`;

  console.log(`[UserContext] ✓ Built enhanced B2B professional context with ${contextParts.length} context parts`);
  console.log(`[UserContext] Context preview:`, contextBlock.substring(0, 200) + '...');
  return contextBlock;
}

/**
 * Extract user ID from JWT token in request
 * Returns null if extraction fails
 */
export function extractUserIdFromRequest(authHeader: string | null): string | null {
  console.log('[UserContext] extractUserIdFromRequest called');

  if (!authHeader) {
    console.log('[UserContext] ⚠️ No authorization header provided');
    return null;
  }

  try {
    // Extract the JWT token (format: "Bearer <token>")
    const token = authHeader.replace('Bearer ', '');
    console.log('[UserContext] JWT token length:', token.length);

    // Decode the JWT payload (middle part)
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.error('[UserContext] ⚠️ Invalid JWT format - expected 3 parts, got', parts.length);
      return null;
    }

    // Decode base64url payload
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

    // Extract user ID from 'sub' claim
    const userId = payload.sub;

    if (!userId) {
      console.error('[UserContext] ⚠️ No sub claim in JWT payload');
      return null;
    }

    console.log('[UserContext] ✓ Extracted user ID from JWT:', userId);
    return userId;
  } catch (error) {
    console.error('[UserContext] ⚠️ Error extracting user ID from JWT:', error);
    return null;
  }
}
