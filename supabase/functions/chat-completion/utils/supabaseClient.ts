
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const apiKey = Deno.env.get('SUPABASE_ANON_KEY')
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

// Create a Supabase client with the service role key to bypass RLS
export const adminClient = createClient(supabaseUrl!, serviceRoleKey!)

// Export a named supabaseClient for other services to use
export const supabaseClient = adminClient
