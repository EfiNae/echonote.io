
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

// Default system prompt to use if database fetch fails
const DEFAULT_SUMMARIZATION_PROMPT = 
  "You are an AI assistant that summarizes transcribed text into key points. Format the summary as structured notes with key concepts, decisions, action items, and important discussion points.";

export async function getSystemPrompt(promptId: string = 'summarization'): Promise<string> {
  try {
    console.log(`Fetching system prompt '${promptId}' from database...`);
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || '';
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || '';
    
    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set");
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    // Create client with explicit options and no auth persistence
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
    
    console.log(`Initialized Supabase client for promptId: "${promptId}"`);
    
    // First try with the exact ID (prioritize summarization)
    const result = await supabase
      .from('system_prompts')
      .select('content')
      .eq('id', promptId)
      .maybeSingle();
    
    if (result.error) {
      console.error(`Error fetching system prompt '${promptId}':`, result.error.message);
      
      // Try with alternative ID if the first one fails
      if (promptId !== 'summary') {
        console.log(`Trying fallback prompt 'summary'...`);
        const fallbackResult = await supabase
          .from('system_prompts')
          .select('content')
          .eq('id', 'summary')
          .maybeSingle();
        
        if (!fallbackResult.error && fallbackResult.data?.content) {
          console.log(`Successfully retrieved fallback prompt 'summary'`);
          // Log the first 100 chars of the prompt content for verification
          console.log(`PROMPT_CONTENT_PREVIEW: ${fallbackResult.data.content.substring(0, 100)}...`);
          console.log(`PROMPT_CONTENT_LENGTH: ${fallbackResult.data.content.length} characters`);
          console.log(`PROMPT_CONTENT_FULL: ${fallbackResult.data.content}`);
          return fallbackResult.data.content;
        }
      }
      
      console.warn(`Could not retrieve any prompt from database, using default`);
      return DEFAULT_SUMMARIZATION_PROMPT;
    }
    
    if (result.data?.content) {
      console.log(`Successfully retrieved prompt '${promptId}' from database (${result.data.content.length} chars)`);
      // Log detailed information about the retrieved prompt
      console.log(`PROMPT_CONTENT_PREVIEW: ${result.data.content.substring(0, 100)}...`);
      console.log(`PROMPT_CONTENT_LENGTH: ${result.data.content.length} characters`);
      console.log(`PROMPT_CONTENT_FULL: ${result.data.content}`);
      return result.data.content;
    } 
    
    // If no data was found with the exact ID, try alternatives
    console.log(`No prompt found with ID '${promptId}', trying alternative IDs...`);
    
    const alternativeIds = ['summarization', 'summary'];
    for (const altId of alternativeIds) {
      if (altId === promptId) continue; // Skip if we already tried this ID
      
      console.log(`Trying alternative ID: '${altId}'...`);
      const altResult = await supabase
        .from('system_prompts')
        .select('content')
        .eq('id', altId)
        .maybeSingle();
      
      if (!altResult.error && altResult.data?.content) {
        console.log(`Successfully retrieved alternative prompt '${altId}'`);
        // Log the first 100 chars of the prompt content for verification
        console.log(`PROMPT_CONTENT_PREVIEW: ${altResult.data.content.substring(0, 100)}...`);
        console.log(`PROMPT_CONTENT_LENGTH: ${altResult.data.content.length} characters`);
        console.log(`PROMPT_CONTENT_FULL: ${altResult.data.content}`);
        return altResult.data.content;
      }
    }
    
    console.warn("No suitable prompt found in database, using default system prompt");
    return DEFAULT_SUMMARIZATION_PROMPT;
  } catch (error) {
    console.error("Critical error in getSystemPrompt:", error);
    return DEFAULT_SUMMARIZATION_PROMPT;
  }
}

export function getFormattingInstructions(): string {
  return `
Follow these formatting rules strictly:
1. Organize the summary into distinct sections with clear headers.
2. Each section should have a descriptive title followed by bullet points.
3. Use bullet points (•) for all list items.
4. Keep related information grouped under the same section.
5. Make sections for different topics or aspects discussed.
6. Bold important terms or phrases using ** or __ markdown.
7. Use a hierarchical structure with main points and sub-points where appropriate.
8. Format is CRITICAL - maintain consistent spacing and indentation.
9. Create a COMPREHENSIVE summary that captures ALL key points from the transcription.
10. DO NOT truncate your response - ensure all relevant information is captured and formatted properly.
11. NEVER EVER end a section abruptly - always complete your thoughts and sections.
12. CRITICALLY IMPORTANT: if you don't have enough tokens to complete the summary properly, shorten it but make sure it remains complete and well-structured.
`;
}

export function getLanguageInstructions(language: string): {
  languageInstruction: string;
  directionInstruction: string;
  isRTL: boolean;
} {
  const languageInstruction = `You MUST provide your summary in ${language} language ONLY. DO NOT translate to English.`;
  
  // Determine if it's RTL language
  const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
  const isRTL = rtlLanguages.includes(language);
  const directionInstruction = isRTL ? "Format the text for right-to-left reading." : "";
  
  return { languageInstruction, directionInstruction, isRTL };
}
