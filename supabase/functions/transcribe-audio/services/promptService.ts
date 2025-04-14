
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
      console.warn("Missing Supabase credentials, using default system prompt");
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
    
    // Try up to 3 times to fetch the prompt with exponential backoff
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        // Try different prompt IDs if specific one isn't found
        let promptData = null;
        let promptError = null;
        
        // First try with the exact ID
        const result = await supabase
          .from('system_prompts')
          .select('content')
          .eq('id', promptId)
          .maybeSingle();
        
        promptData = result.data;
        promptError = result.error;
        
        if (promptError) {
          console.warn(`Attempt ${attempt}: Error fetching system prompt:`, promptError.message);
          if (attempt < 3) {
            const delay = Math.pow(2, attempt) * 500; // Exponential backoff
            console.log(`Retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          throw promptError;
        }
        
        if (promptData?.content) {
          console.log(`Successfully retrieved prompt '${promptId}' from database (${promptData.content.length} chars)`);
          return promptData.content;
        } else {
          console.warn(`No prompt found with ID '${promptId}', trying alternate IDs...`);
          
          // Try fallback IDs if the specific one wasn't found
          const fallbackIds = ['summarization', 'summary'];
          
          for (const fallbackId of fallbackIds) {
            if (fallbackId === promptId) continue;
            
            console.log(`Trying fallback ID: "${fallbackId}"`);
            
            const fallbackResult = await supabase
              .from('system_prompts')
              .select('content')
              .eq('id', fallbackId)
              .maybeSingle();
              
            if (!fallbackResult.error && fallbackResult.data?.content) {
              console.log(`Using fallback '${fallbackId}' prompt instead of '${promptId}'`);
              return fallbackResult.data.content;
            }
          }
          
          console.warn("No suitable prompt found in database, using default system prompt");
          return DEFAULT_SUMMARIZATION_PROMPT;
        }
      } catch (fetchError) {
        if (attempt >= 3) {
          console.error("All retry attempts failed, using default system prompt");
          return DEFAULT_SUMMARIZATION_PROMPT;
        }
        const delay = Math.pow(2, attempt) * 500; // Exponential backoff
        console.log(`Fetch attempt ${attempt} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    // Fallback if all retries fail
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
