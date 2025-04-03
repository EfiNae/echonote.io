
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "./utils/corsHeaders.ts";
import { getSystemPrompt } from "./utils/promptService.ts";
import { supabaseClient } from "./utils/supabaseClient.ts";
import { getChatCompletion } from "./services/openaiService.ts";

// Main function to handle requests
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { noteIds, title, userId } = await req.json();
    console.log(`Generating meta-summary for notes: ${JSON.stringify(noteIds)}`);

    if (!noteIds || !Array.isArray(noteIds) || noteIds.length === 0) {
      throw new Error('No note IDs provided');
    }

    if (noteIds.length > 3) {
      throw new Error('Maximum of 3 notes allowed for meta-summary');
    }

    if (!title) {
      throw new Error('Title is required');
    }

    // Fetch notes from Supabase
    const { data: notes, error: notesError } = await supabaseClient
      .from('notes')
      .select('id, title, summary')
      .in('id', noteIds);

    if (notesError) {
      console.error('Error fetching notes:', notesError);
      throw new Error('Failed to fetch notes');
    }

    if (!notes || notes.length === 0) {
      throw new Error('No valid notes found');
    }

    console.log(`Successfully fetched ${notes.length} notes`);

    // Get the system prompt for meta-summary generation
    const systemPrompt = await getSystemPrompt('meta_summary_generation');
    console.log('Retrieved system prompt for meta-summary generation');
    
    // Format notes for OpenAI prompt
    const notesText = notes.map((note, index) => (
      `Summary ${index + 1}: ${note.title}\n\n${note.summary || 'No summary available'}`
    )).join('\n\n---\n\n');

    console.log(`Formatted ${notes.length} notes for the OpenAI prompt`);

    // Prepare the messages for OpenAI
    const messages = [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: `Generate a meta-summary combining these ${notes.length} summaries:\n\n${notesText}`
      }
    ];

    console.log('Sending request to OpenAI for meta-summary generation');
    
    // Call OpenAI API for the meta-summary using GPT-4o
    const metaSummaryText = await getChatCompletion(messages);
    
    if (!metaSummaryText) {
      throw new Error('Failed to generate meta-summary');
    }

    console.log('Successfully generated meta-summary from OpenAI');

    // Insert the meta-summary into the database
    const { data: metaSummary, error: insertError } = await supabaseClient
      .from('meta_summaries')
      .insert({
        user_id: userId,
        title: title,
        content: metaSummaryText,
        summaries_included: noteIds
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting meta-summary:', insertError);
      throw new Error('Failed to save meta-summary');
    }

    console.log('Meta-summary successfully stored in database');

    // Return the result
    return new Response(JSON.stringify({
      success: true,
      metaSummary
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error('Error in generate-meta-summary function:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message || 'An unknown error occurred'
    }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
