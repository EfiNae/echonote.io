
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

// Get environment variables with safety checks
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

// Validate required environment variables
if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing required environment variables: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

// Create a Supabase client with the service role key to bypass RLS
export const adminClient = createClient(
  supabaseUrl || '', 
  serviceRoleKey || '', 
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
    const { data, error } = await adminClient.from('system_prompts').select('id').limit(1);
    if (error) {
      console.error('Error testing Supabase connection:', error.message);
    } else {
      console.log('Supabase connection successful');
    }
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
})();

// Export a named supabaseClient for other services to use
export const supabaseClient = adminClient;
