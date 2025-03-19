
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// CloudConvert configuration
const CLOUDCONVERT_API_KEY = Deno.env.get('CLOUDCONVERT_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('start-trim-job function invoked at:', new Date().toISOString());
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log('Request body successfully parsed');
    } catch (err) {
      console.error('Error parsing request body:', err);
      throw new Error('Invalid request body format');
    }
    
    const { jobId, segmentId, startTime, endTime } = body || {};
    
    if (!jobId) {
      console.error('No jobId provided in request');
      throw new Error('jobId is required');
    }

    console.log('Starting trim job:', {
      jobId,
      segmentId,
      startTime,
      endTime
    });

    // Start the import job
    const apiUrl = `https://api.cloudconvert.com/v2/jobs/${jobId}/start`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CLOUDCONVERT_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('CloudConvert job start error:', errorText);
      throw new Error(`CloudConvert job start failed: ${errorText}`);
    }

    const result = await response.json();
    console.log('CloudConvert job started successfully:', result.data.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Trim job started successfully",
        jobId: result.data.id,
        segmentId
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Error in start-trim-job function:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
