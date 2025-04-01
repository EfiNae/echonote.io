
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

// Helper function to detect language from text
function detectLanguage(text) {
  // Simple language detection based on character sets and common words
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
  
  // Add more language detection as needed
  
  // Default to English
  console.log("Defaulting to English language");
  return "english";
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, noteContext } = await req.json();
    
    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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

    // Detect the user's language from their messages
    let userLanguage = "english";
    const userMessages = messages.filter(msg => msg.role === "user");
    if (userMessages.length > 0) {
      const lastUserMessage = userMessages[userMessages.length - 1].content;
      userLanguage = detectLanguage(lastUserMessage);
    }
    
    console.log("User language detected:", userLanguage);

    // Add language instruction to system prompt
    let languageInstruction = "";
    if (userLanguage === "hebrew") {
      languageInstruction = "המשתמש כותב בעברית. אנא השב בעברית בלבד.";
    } else if (userLanguage === "arabic") {
      languageInstruction = "المستخدم يكتب بالعربية. يرجى الرد باللغة العربية فقط.";
    }
    
    // Add system message for brainstorming context
    const systemMessage = {
      role: "system",
      content: systemPromptContent + (languageInstruction ? "\n\n" + languageInstruction : "")
    };

    // Add note context as "system" message if provided
    const apiMessages = [systemMessage];
    
    if (noteContext) {
      // Add note context as a system message (will be hidden from the user)
      apiMessages.push({
        role: "system",
        content: `Additional context from user notes: ${noteContext}`
      });
      
      console.log("Added note context to API messages:", 
        `Additional context from user notes: ${noteContext.substring(0, 100)}...`);
    }
    
    // Add user messages last to preserve conversation flow
    apiMessages.push(...messages);

    console.log("Calling OpenAI with messages:", JSON.stringify(apiMessages).substring(0, 100) + "...");

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // Using a more efficient model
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

    console.log("Received response from OpenAI:", assistantResponse.substring(0, 100) + "...");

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
