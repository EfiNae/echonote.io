
-- Query to fetch the 'summarization' system prompt
SELECT id, content, length(content) as content_length 
FROM system_prompts 
WHERE id = 'summarization';
