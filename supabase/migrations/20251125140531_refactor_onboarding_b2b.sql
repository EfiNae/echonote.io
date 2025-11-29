-- =====================================================================
-- B2B Professional Onboarding Refactor
-- Date: 2025-11-25
-- Purpose: Transform EchoNote to focus on B2B professionals in tech
-- =====================================================================

-- Add new professional context columns to profiles table
-- All columns are nullable to support existing users and gradual migration

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS job_role TEXT,
ADD COLUMN IF NOT EXISTS seniority_level TEXT,
ADD COLUMN IF NOT EXISTS industry TEXT,
ADD COLUMN IF NOT EXISTS company_size TEXT,
ADD COLUMN IF NOT EXISTS tech_stack TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS work_focus TEXT,
ADD COLUMN IF NOT EXISTS team_size TEXT,
ADD COLUMN IF NOT EXISTS collaboration_type TEXT[];

-- Add indexes for common queries
CREATE INDEX IF NOT EXISTS idx_profiles_job_role ON public.profiles(job_role);
CREATE INDEX IF NOT EXISTS idx_profiles_industry ON public.profiles(industry);
CREATE INDEX IF NOT EXISTS idx_profiles_seniority_level ON public.profiles(seniority_level);

-- Add helpful comments for documentation
COMMENT ON COLUMN public.profiles.job_role IS 'User''s professional role (e.g., Software Engineer, Product Manager)';
COMMENT ON COLUMN public.profiles.seniority_level IS 'Professional seniority level (e.g., Junior, Mid-level, Senior, Staff, Lead, Director+)';
COMMENT ON COLUMN public.profiles.industry IS 'Industry sector (e.g., SaaS & Cloud Services, FinTech, E-commerce)';
COMMENT ON COLUMN public.profiles.company_size IS 'Company size range (e.g., Startup 1-50, Mid-size 51-500, Large 501-5000, Enterprise 5000+)';
COMMENT ON COLUMN public.profiles.tech_stack IS 'Array of technologies and tools used (e.g., React, TypeScript, AWS, PostgreSQL)';
COMMENT ON COLUMN public.profiles.work_focus IS 'Primary work responsibilities and focus areas';
COMMENT ON COLUMN public.profiles.team_size IS 'Team size (e.g., Solo, 2-5, 6-10, 11-20, 20+)';
COMMENT ON COLUMN public.profiles.collaboration_type IS 'Array of collaboration styles (e.g., Cross-functional, Engineering-only, Remote-first)';

-- Optional: Data migration for existing users with user_type = 'professional'
-- Map legacy fields to new fields where possible
UPDATE public.profiles
SET
  industry = CASE
    WHEN field IS NOT NULL AND field != '' THEN field
    ELSE NULL
  END,
  work_focus = CASE
    WHEN topics IS NOT NULL AND topics != '' THEN topics
    ELSE NULL
  END
WHERE onboarding_completed = true
  AND job_role IS NULL
  AND (field IS NOT NULL OR topics IS NOT NULL);

-- Add comment to explain the migration approach
COMMENT ON TABLE public.profiles IS 'User profiles with professional context for B2B personalization. Legacy fields (user_type, field, topics) maintained for backward compatibility.';
