
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.31.0';

// Get environment variables with safety checks
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

// Validate required environment variables
if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

// Create and export the client
export const supabaseClient = createClient(
  supabaseUrl || '', 
  supabaseServiceKey || '',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetch,
    },
  }
);

// Verify client connection
(async () => {
  try {
    const { data, error } = await supabaseClient.from('system_prompts').select('id').limit(1);
    if (error) {
      console.error('Error testing Supabase connection:', error.message);
    } else {
      console.log('Supabase connection successful');
    }
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
})();
