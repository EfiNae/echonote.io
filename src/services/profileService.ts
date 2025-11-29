import { supabase } from '@/integrations/supabase/client';
import type { UserProfile } from '@/types/notes';

/**
 * Get the current user's profile
 */
export const getCurrentProfile = async (): Promise<UserProfile | null> => {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      id,
      first_name,
      last_name,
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
      onboarding_completed,
      ai_model_preference
    `)
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) {
    console.error('Error fetching profile:', error);
    throw error;
  }

  return profile as UserProfile;
};

/**
 * Get a profile by user ID
 */
export const getProfileById = async (userId: string): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      first_name,
      last_name,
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
      onboarding_completed,
      ai_model_preference
    `)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching profile:', error);
    throw error;
  }

  return data as UserProfile;
};

/**
 * Update the current user's profile
 */
export const updateProfile = async (
  userId: string,
  updates: Partial<Omit<UserProfile, 'id'>>
): Promise<UserProfile> => {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating profile:', error);
    throw error;
  }

  console.log('Profile updated successfully');
  return data as UserProfile;
};

/**
 * Update user preferences
 */
export const updatePreferences = async (
  userId: string,
  aiPreferences: any
): Promise<void> => {
  const { error } = await supabase
    .from('profiles')
    .update({ ai_preferences: aiPreferences })
    .eq('id', userId);

  if (error) {
    console.error('Error updating preferences:', error);
    throw error;
  }

  console.log('Preferences updated successfully');
};

/**
 * Update user context
 */
export const updateUserContext = async (
  userId: string,
  userContext: string
): Promise<void> => {
  const { error } = await supabase
    .from('profiles')
    .update({ user_context: userContext })
    .eq('id', userId);

  if (error) {
    console.error('Error updating user context:', error);
    throw error;
  }

  console.log('User context updated successfully');
};

/**
 * Complete onboarding for a user
 */
export const completeOnboarding = async (
  userId: string,
  profileData: {
    // New B2B professional fields
    job_role: string;
    seniority_level?: string;
    industry: string;
    company_size: string;
    tech_stack: string[];
    work_focus: string;
    team_size?: string;
    collaboration_type?: string[];
    ai_preferences?: string[];
    // Legacy fields (optional for backward compatibility)
    user_type?: string;
    first_name?: string;
    last_name?: string;
    field?: string;
    topics?: string;
  }
): Promise<UserProfile> => {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...profileData,
      onboarding_completed: true
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error completing onboarding:', error);
    throw error;
  }

  console.log('B2B Professional onboarding completed successfully');
  return data as UserProfile;
};

/**
 * Check if user has completed onboarding
 */
export const hasCompletedOnboarding = async (userId: string): Promise<boolean> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('onboarding_completed')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error checking onboarding status:', error);
    throw error;
  }

  return data?.onboarding_completed ?? false;
};

/**
 * Update professional context (post-onboarding)
 */
export const updateProfessionalContext = async (
  userId: string,
  professionalData: {
    job_role?: string;
    seniority_level?: string;
    industry?: string;
    company_size?: string;
    tech_stack?: string[];
    work_focus?: string;
    team_size?: string;
    collaboration_type?: string[];
  }
): Promise<UserProfile> => {
  const { data, error } = await supabase
    .from('profiles')
    .update(professionalData)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating professional context:', error);
    throw error;
  }

  console.log('Professional context updated successfully');
  return data as UserProfile;
};

/**
 * Get user's AI model preference
 */
export const getAIModelPreference = async (userId: string): Promise<'gpt' | 'claude'> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('ai_model_preference')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching AI model preference:', error);
    return 'claude'; // Default to Claude
  }

  return (data?.ai_model_preference as 'gpt' | 'claude') || 'claude';
};

/**
 * Update user's AI model preference
 */
export const updateAIModelPreference = async (
  userId: string,
  preference: 'gpt' | 'claude'
): Promise<void> => {
  const { error } = await supabase
    .from('profiles')
    .update({ ai_model_preference: preference })
    .eq('id', userId);

  if (error) {
    console.error('Error updating AI model preference:', error);
    throw error;
  }

  console.log(`AI model preference updated to: ${preference}`);
};

/**
 * Get user's web search preferences
 */
export const getWebSearchPreferences = async (userId: string): Promise<{
  enableByDefault: boolean;
  autoDetect: boolean;
}> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('enable_web_search_by_default, web_search_auto_detect')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching web search preferences:', error);
    return { enableByDefault: false, autoDetect: true }; // Safe defaults
  }

  return {
    enableByDefault: data?.enable_web_search_by_default ?? false,
    autoDetect: data?.web_search_auto_detect ?? true,
  };
};

/**
 * Update user's web search preferences
 */
export const updateWebSearchPreferences = async (
  userId: string,
  preferences: {
    enableByDefault?: boolean;
    autoDetect?: boolean;
  }
): Promise<void> => {
  const updates: any = {};

  if (preferences.enableByDefault !== undefined) {
    updates.enable_web_search_by_default = preferences.enableByDefault;
  }

  if (preferences.autoDetect !== undefined) {
    updates.web_search_auto_detect = preferences.autoDetect;
  }

  const { error} = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);

  if (error) {
    console.error('Error updating web search preferences:', error);
    throw error;
  }

  console.log('Web search preferences updated:', preferences);
};
