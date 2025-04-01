
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Enhanced language detection
function detectLanguage(text) {
  // If there's no text, default to English
  if (!text || text.trim().length === 0) {
    return "english";
  }
  
  // Hebrew detection - check for Hebrew Unicode range
  const hebrewPattern = /[\u0590-\u05FF]/;
  if (hebrewPattern.test(text)) {
    console.log("Detected Hebrew language");
    return "hebrew";
  }
  
  // Arabic detection
  const arabicPattern = /[\u0600-\u06FF]/;
  if (arabicPattern.test(text)) {
    console.log("Detected Arabic language");
    return "arabic";
  }
  
  // Default to English
  console.log("Defaulting to English language");
  return "english";
}

// Improved note context formatting
function formatNoteContext(noteContext) {
  if (!noteContext || noteContext.trim().length === 0) {
    return null;
  }
  
  // Create a more detailed and explicit context message for the AI
  const formattedContext = `
  IMPORTANT - USER HAS ATTACHED NOTES WITH THIS CONTENT:
  ===================================================
  ${noteContext}
  ===================================================
  
  INSTRUCTIONS:
  1. You MUST incorporate the information from these notes in your responses
  2. You MUST reference this context when answering questions about the attached notes
  3. If asked about these notes, explain what you understand from them based on the content above
  4. Do NOT say you cannot see or access the notes - you have their content above
  5. You can see the notes attached to this conversation, use their content to provide relevant answers
  6. If the user mentions specific notes by title, you can refer to them using the titles provided above
  `;
  
  console.log("Formatted note context (first 100 chars):", formattedContext.substring(0, 100) + "...");
  return formattedContext;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, chatId, noteIds } = await req.json();
    
    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log("Received request with chatId:", chatId);
    console.log("Received noteIds:", noteIds);
    
    // Fetch attached notes from database
    let noteContext = "";
    
    if (noteIds && noteIds.length > 0) {
      console.log(`Fetching ${noteIds.length} notes content from database...`);
      
      const { data: notesData, error: notesError } = await supabase
        .from('notes')
        .select('title, content, summary')
        .in('id', noteIds);
      
      if (notesError) {
        console.error("Error fetching notes:", notesError);
      } else if (notesData && notesData.length > 0) {
        noteContext = notesData.map((note, i) => {
          const noteContent = note.summary || note.content || "No content available";
          return `NOTE ${i+1} - Title: "${note.title}"\n\nContent:\n${noteContent}\n\n`;
        }).join("---\n\n");
        
        console.log(`Successfully fetched ${notesData.length} notes. Sample content:`, 
          noteContext.substring(0, 100) + (noteContext.length > 100 ? "..." : ""));
      } else {
        console.log("No notes found for the provided IDs");
      }
    }

    // Fetch the brainstorming system prompt from the database
    const { data: promptData, error: promptError } = await supabase
      .from('system_prompts')
      .select('content')
      .eq('id', 'brainstorming')
      .single();

    if (promptError) {
      console.error("Error fetching system prompt:", promptError);
      // Fall back to default prompt if we can't fetch from database
      var systemPromptContent = "You are an AI brainstorming assistant that helps users develop and refine ideas. Be supportive, ask clarifying questions, and suggest related concepts. Keep responses concise and focused on helping the user expand their thinking.";
    } else {
      var systemPromptContent = promptData.content;
      console.log("Using system prompt from database:", systemPromptContent.substring(0, 100) + "...");
    }

    // Detect user language from the most recent user message
    let userLanguage = "english";
    const userMessages = messages.filter(msg => msg.role === "user");
    if (userMessages.length > 0) {
      const lastUserMessage = userMessages[userMessages.length - 1].content;
      userLanguage = detectLanguage(lastUserMessage);
      console.log("User language detected:", userLanguage);
    }
    
    // Add language instruction to system prompt
    let languageInstruction = "";
    if (userLanguage === "hebrew") {
      languageInstruction = "המשתמש כותב בעברית. אנא השב בעברית בלבד. תרגם את כל תשובותיך לעברית. אל תאמר שאתה לא יכול לראות את ההערות אם הן צורפו - תוכנן מופיע כטקסט בהוראות המערכת.";
    } else if (userLanguage === "arabic") {
      languageInstruction = "المستخدم يكتب بالعربية. يرجى الرد باللغة العربية فقط. ترجم جميع إجاباتك إلى العربية. لا تقل أنك لا تستطيع رؤية الملاحظات إذا تم إرفاقها - محتواها يظهر كنص في تعليمات النظام.";
    }
    
    // Prepare system message with language instruction if needed
    const systemMessage = {
      role: "system",
      content: systemPromptContent + (languageInstruction ? "\n\n" + languageInstruction : "")
    };

    // Start building API messages with system message
    const apiMessages = [systemMessage];
    
    // Add formatted note context if provided - make this a priority system message
    if (noteContext) {
      const formattedNoteContext = formatNoteContext(noteContext);
      if (formattedNoteContext) {
        apiMessages.push({
          role: "system",
          content: formattedNoteContext
        });
        
        console.log("Added note context to API messages");
      }
    }
    
    // Add user messages last to preserve conversation flow
    apiMessages.push(...messages);

    console.log("Calling OpenAI with messages count:", apiMessages.length);
    console.log("Language setting:", userLanguage);
    if (noteContext) {
      console.log("Note context included (first 100 chars):", noteContext.substring(0, 100) + "...");
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: apiMessages,
        temperature: 0.7,
        max_tokens: 600
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("OpenAI API error:", errorData);
      throw new Error(`OpenAI API error: ${response.status} ${errorData}`);
    }

    const data = await response.json();
    const assistantResponse = data.choices[0].message.content;

    console.log("Received response from OpenAI (first 100 chars):", assistantResponse.substring(0, 100) + "...");

    return new Response(
      JSON.stringify({ response: assistantResponse }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("Error:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
