
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get user by email
    const { data: users, error: userError } = await supabaseClient.auth
      .admin
      .listUsers();

    if (userError) throw userError;

    const user = users.users.find(u => u.email === 'goodly20@gmail.com');
    if (!user) throw new Error('User not found');

    // Get user's profile
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) throw profileError;

    // Generate prompts exactly as they would be in transcribe-audio
    const basePrompt = profile.user_type === 'student' 
      ? "You are an expert academic note-taker specializing in creating clear, structured summaries of lectures and academic content."
      : "You are an expert business analyst specializing in creating actionable summaries of meetings and professional discussions.";

    const contextPrompt = `Focus on content related to ${profile.field}. Pay special attention to topics involving ${profile.topics}. ${
      profile.ai_preferences?.length > 0
        ? `The user wants you to: ${profile.ai_preferences.join('. ')}.` 
        : ''
    }`;

    const finalPrompts = {
      basePrompt,
      contextPrompt,
      combinedPrompt: `${basePrompt}\n\n${contextPrompt}`,
      userProfile: {
        userType: profile.user_type,
        field: profile.field,
        topics: profile.topics,
        aiPreferences: profile.ai_preferences
      }
    };

    console.log('Generated prompts:', finalPrompts);

    return new Response(
      JSON.stringify(finalPrompts),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
