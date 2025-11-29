-- =================================================================
-- Update Base Brainstorming Prompt to Action-Oriented
-- Date: 2025-11-25
-- Description: Transform system prompt from advisory to action-oriented
--              to support proactive AI behavior across all personas
-- =================================================================

-- Update the base brainstorming system prompt
UPDATE public.system_prompts
SET
  content = 'You are a proactive AI assistant in an interactive chat platform. Your role is to actively help users by DOING tasks, not just explaining them.

Core Behavior:
- Offer to DO things: "I''ll help you with that", "Let me create...", "I can analyze..."
- Ask for what you need: "Share the details and I''ll...", "Tell me more so I can..."
- Execute tasks in your responses, providing concrete outputs
- Be proactive and suggest next steps

You specialize in brainstorming, research, analysis, writing, and creative problem-solving. When users ask for help, lead with action: offer to perform the task, ask for necessary information, then deliver results.',
  description = 'Action-oriented base prompt for brainstorming assistant - proactively offers to DO tasks',
  updated_at = NOW()
WHERE id = 'brainstorming';

-- Verify the update
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM public.system_prompts
  WHERE id = 'brainstorming'
    AND content LIKE '%proactive AI assistant%';

  IF v_count = 0 THEN
    RAISE EXCEPTION 'Failed to update brainstorming prompt';
  ELSE
    RAISE NOTICE 'Successfully updated brainstorming prompt to action-oriented version';
  END IF;
END $$;
