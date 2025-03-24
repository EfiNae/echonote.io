
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.5.0';

// Initialize Supabase client
const supabaseUrl = Deno.env.get("SUPABASE_URL") || '';
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// Function to split long transcriptions into manageable chunks
function chunkTranscription(transcription: string, maxChunkSize: number = 8000): string[] {
  if (transcription.length <= maxChunkSize) {
    return [transcription];
  }

  // Find sentence boundaries to split at
  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < transcription.length) {
    let endIndex = Math.min(startIndex + maxChunkSize, transcription.length);
    
    // Try to find sentence boundary (., !, ?) to make a clean cut
    if (endIndex < transcription.length) {
      const possibleEndIndex = transcription.substring(startIndex, endIndex + 100)
        .search(/[.!?]\s/);
      
      if (possibleEndIndex > 0) {
        endIndex = startIndex + possibleEndIndex + 2; // +2 to include the punctuation and space
      }
    }
    
    chunks.push(transcription.substring(startIndex, endIndex));
    startIndex = endIndex;
  }

  console.log(`Split transcription into ${chunks.length} chunks (max size: ${maxChunkSize} chars)`);
  return chunks;
}

// Function to verify the summary is complete and not truncated
function isCompleteSummary(summary: string): boolean {
  // Check if the summary has at least 2 bullet points and ends properly
  const bulletPointCount = (summary.match(/•/g) || []).length;
  const hasProperEnding = !summary.endsWith('...') && 
                          !summary.match(/\*\*[^*]*$/) && // Doesn't end with unclosed bold marker
                          !summary.match(/^.*•[^•]*$/); // Doesn't end with just one bullet point
  
  console.log(`Summary verification: ${bulletPointCount} bullet points, proper ending: ${hasProperEnding}`);
  return bulletPointCount >= 2 && hasProperEnding;
}

export async function createSummary(
  transcription: string,
  language: string = "en"
): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  if (!transcription) {
    throw new Error("No transcription provided for summary generation");
  }

  try {
    console.log("Creating summary with OpenAI");
    console.log("Using language:", language);
    console.log("Transcription length:", transcription.length, "characters");
    
    // Fetch the system prompt from the database
    console.log("Fetching system prompt from database");
    const { data: promptData, error: promptError } = await supabase
      .from('system_prompts')
      .select('content')
      .eq('id', 'summarization')
      .single();
    
    if (promptError) {
      console.warn("Error fetching system prompt:", promptError.message);
      console.log("Using default system prompt");
    }
    
    // Use the fetched prompt or a default one if not found
    const systemPrompt = promptData?.content || 
      "You are an AI assistant that summarizes transcribed text into key points. Format the summary as structured notes with key concepts, decisions, action items, and important discussion points.";
    
    console.log("Using system prompt:", {
      promptLength: systemPrompt.length,
      promptFirstFewWords: systemPrompt.substring(0, 50) + "..."
    });
    
    // Create language-specific instruction
    const languageInstruction = `You MUST provide your summary in ${language} language ONLY. DO NOT translate to English.`;
    
    // Determine if it's RTL language
    const rtlLanguages = ['he', 'ar', 'fa', 'ur'];
    const isRTL = rtlLanguages.includes(language);
    const directionInstruction = isRTL ? "Format the text for right-to-left reading." : "";
    
    // Add formatting instructions for consistent professional appearance
    const formattingInstructions = `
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
    
    console.log(`Language instructions: ${languageInstruction} ${directionInstruction}`);
    
    // Always use chunking for more reliable processing
    const transcriptionChunks = chunkTranscription(transcription, 8000);
    console.log(`Split transcription into ${transcriptionChunks.length} chunks for processing`);
    
    let fullSummary = '';
    let retryCount = 0;
    const MAX_RETRIES = 2;
    
    // Process each chunk or the full transcription
    if (transcriptionChunks.length > 1) {
      // Process in chunks and concatenate results
      const chunkSummaries = [];
      
      for (let i = 0; i < transcriptionChunks.length; i++) {
        console.log(`Processing chunk ${i+1}/${transcriptionChunks.length} (${transcriptionChunks[i].length} chars)`);
        const chunk = transcriptionChunks[i];
        
        try {
          const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${OPENAI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nThis is part ${i+1} of ${transcriptionChunks.length} of the transcription.`
                },
                {
                  role: "user",
                  content: `Please provide a comprehensive summary of the following transcription (part ${i+1} of ${transcriptionChunks.length}), highlighting the key points, main ideas, and important details. IMPORTANT: Your entire response MUST be in ${language} language only. DO NOT translate to English.\n\nOrganize the summary with clear section headers and bullet points under each section. Use the • symbol for each bullet point. Format consistently like a professional document.\n\nTranscription Part ${i+1}:\n${chunk}`
                }
              ],
              temperature: 0.3, // Lower temperature for more consistent output
              max_tokens: 4000  // Reduced token limit to prevent timeout issues
            })
          });
          
          if (!response.ok) {
            const errorText = await response.text();
            console.error("OpenAI API error:", errorText);
            throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
          }
          
          const data = await response.json();
          const chunkSummary = data.choices[0].message.content;
          console.log(`Chunk ${i+1} summary length: ${chunkSummary.length} chars`);
          chunkSummaries.push(chunkSummary);
        } catch (error) {
          console.error(`Error processing chunk ${i+1}:`, error);
          // Continue with other chunks even if one fails
          chunkSummaries.push(`[Error processing chunk ${i+1}: ${error.message}]`);
        }
      }
      
      // If we processed multiple chunks, we need to combine them
      if (chunkSummaries.length > 1) {
        console.log("Combining chunk summaries into a cohesive final summary");
        
        try {
          const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${OPENAI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nYou are consolidating multiple summaries into one comprehensive summary.`
                },
                {
                  role: "user",
                  content: `Please integrate these separate summaries into one cohesive, well-structured comprehensive summary. Eliminate redundancies, organize related information together, and ensure the final summary covers all important points from the original transcription. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nHere are the summaries to integrate:\n\n${chunkSummaries.join('\n\n==========\n\n')}`
                }
              ],
              temperature: 0.3,
              max_tokens: 4000
            })
          });
          
          if (!response.ok) {
            const errorText = await response.text();
            console.error("OpenAI API error during summarization consolidation:", errorText);
            throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
          }
          
          const data = await response.json();
          fullSummary = data.choices[0].message.content;
          
          // Check if summary appears complete
          if (!isCompleteSummary(fullSummary) && retryCount < MAX_RETRIES) {
            console.log("Summary appears incomplete, retrying with more focused prompt...");
            retryCount++;
            
            // Retry with a more focused prompt
            const retryResponse = await fetch("https://api.openai.com/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${OPENAI_API_KEY}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                  {
                    role: "system",
                    content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}\n\nYou are creating a COMPLETE summary with CLEAR SECTIONS and BULLET POINTS. Ensure your summary is COMPLETE and NOT TRUNCATED.`
                  },
                  {
                    role: "user",
                    content: `The previous summary attempt was incomplete. Create a more concise but COMPLETE summary of the following content. Focus on the key points only, but make sure to cover ALL main topics and end each section properly. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nContent to summarize:\n${transcription.substring(0, 8000)}`
                  }
                ],
                temperature: 0.2,
                max_tokens: 3000
              })
            });
            
            if (retryResponse.ok) {
              const retryData = await retryResponse.json();
              fullSummary = retryData.choices[0].message.content;
              console.log("Retry generated a new summary with length:", fullSummary.length);
            }
          }
        } catch (error) {
          console.error("Error combining summaries:", error);
          // If combination fails, just concatenate the chunk summaries
          fullSummary = chunkSummaries.join('\n\n==========\n\n');
        }
      } else {
        fullSummary = chunkSummaries[0];
      }
    } else {
      // Process the entire transcription in one go (for shorter transcriptions)
      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}`
              },
              {
                role: "user",
                content: `Please provide a comprehensive summary of the following transcription, highlighting the key points, main ideas, and important details. IMPORTANT: Your entire response MUST be in ${language} language only. DO NOT translate to English.\n\nOrganize the summary with clear section headers and bullet points under each section. Use the • symbol for each bullet point. Format consistently like a professional document.\n\nTranscription:\n${transcription}`
              }
            ],
            temperature: 0.3,
            max_tokens: 4000  // Reduced from 8000 to 4000 for more reliable completion
          })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("OpenAI API error:", errorText);
          throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
        }
        
        const data = await response.json();
        fullSummary = data.choices[0].message.content;
        
        // Check if summary appears complete
        if (!isCompleteSummary(fullSummary) && retryCount < MAX_RETRIES) {
          console.log("Summary appears incomplete, retrying with more focused prompt...");
          retryCount++;
          
          // Retry with a more focused prompt
          const retryResponse = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${OPENAI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content: `${systemPrompt}\n\n${formattingInstructions}\n\n${languageInstruction} ${directionInstruction}`
                },
                {
                  role: "user",
                  content: `Create a more concise but COMPLETE summary of the following content. Focus on the key points only, but make sure to cover ALL main topics. IMPORTANT: Your entire response MUST be in ${language} language only.\n\nContent to summarize:\n${transcription}`
                }
              ],
              temperature: 0.2,
              max_tokens: 3000
            })
          });
          
          if (retryResponse.ok) {
            const retryData = await retryResponse.json();
            fullSummary = retryData.choices[0].message.content;
            console.log("Retry generated a new summary with length:", fullSummary.length);
          }
        }
      } catch (error) {
        console.error("Error generating single summary:", error);
        throw error; // Rethrow to be handled by the caller
      }
    }
    
    console.log("Summary generated successfully");
    console.log(`Summary language: ${language}`);
    console.log(`Summary length: ${fullSummary.length} characters`);
    console.log(`Is summary complete: ${isCompleteSummary(fullSummary)}`);
    
    return fullSummary;
  } catch (error) {
    console.error("Error in summaryService:", error);
    throw new Error(`Error generating summary: ${error.message}`);
  }
}
