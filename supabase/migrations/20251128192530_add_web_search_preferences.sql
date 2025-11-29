-- Add web search preference columns to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS enable_web_search_by_default BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS web_search_auto_detect BOOLEAN DEFAULT true;

-- Add index for common queries
CREATE INDEX IF NOT EXISTS idx_profiles_web_search_prefs
ON public.profiles(enable_web_search_by_default);

-- Add comments
COMMENT ON COLUMN public.profiles.enable_web_search_by_default IS
  'If true, always enable web search. If false, only when user toggles or auto-detected.';
COMMENT ON COLUMN public.profiles.web_search_auto_detect IS
  'If true, automatically detect search intent (e.g., "search for X"). If false, only manual toggle.';

-- Add per-chat override column to brainstorming_chats table
ALTER TABLE public.brainstorming_chats
ADD COLUMN IF NOT EXISTS web_search_enabled BOOLEAN DEFAULT NULL;

COMMENT ON COLUMN public.brainstorming_chats.web_search_enabled IS
  'Per-chat override for web search. NULL = use profile default, true/false = override.';
