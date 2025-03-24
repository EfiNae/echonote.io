
// Import XHR polyfill for Deno
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
// Use the native crypto module instead of the specific imports
import { encode as base64Encode } from "https://deno.land/std@0.208.0/encoding/base64.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Create a Supabase client with the service role key for storage access
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// Hardcode the signing secret with the exact value provided by the user
const CLOUDCONVERT_SIGNING_SECRET = "8JVKeKr38vfXj9qWRAGq8dmc4XiFiIO6"; 

// Add enhanced logging for troubleshooting
function logDebug(message: string, data?: any) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    message,
    ...(data && { data })
  };
  console.log(JSON.stringify(logEntry));
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logDebug('convert-audio function invoked');
    
    // Parse request body
    let body;
    try {
      body = await req.json();
      logDebug('Request body successfully parsed', body);
    } catch (err) {
      logDebug('Error parsing request body', { error: err });
      throw new Error('Invalid request body format');
    }
    
    const { fileName, fileType, filePath, processingMode } = body || {};
    
    if (!fileName) {
      logDebug('No file name provided in request');
      throw new Error('No file name provided');
    }

    logDebug('Using signing secret', { secret: CLOUDCONVERT_SIGNING_SECRET.substring(0, 3) + '...' });
    
    // Generate a unique ID for this conversion job
    const jobId = crypto.randomUUID();
    logDebug('Generated unique job ID', { jobId });

    // Create the CloudConvert job parameters
    const jobParameters = {
      tasks: {
        "import-1": {
          operation: "import/upload"
        },
        "task-1": {
          operation: "convert",
          input: "import-1",
          output_format: "mp3",
          audio_codec: "mp3",
          audio_bitrate: 64,        // Reduced to 64kbps
          audio_channels: 1,         // Convert to mono
          audio_frequency: 22050,    // Lower sample rate
          normalize: true            // Normalize audio levels
        },
        "export-1": {
          operation: "export/url",
          input: "task-1"
        }
      }
    };

    // Current timestamp (expiration time)
    const timestamp = Math.floor(Date.now() / 1000) + 3600; // 1 hour validity
    
    // Server-side processing mode - get file from storage
    if (processingMode === 'storage' && filePath) {
      logDebug('Using server-side storage processing mode with Signed URL approach', { filePath });
      
      try {
        // Download the file from Supabase storage
        logDebug('Downloading file from Supabase storage', { bucket: 'temp_audio', path: filePath });
        const { data: fileData, error: downloadError } = await supabaseAdmin
          .storage
          .from('temp_audio')
          .download(filePath);
          
        if (downloadError) {
          logDebug('Error downloading file from storage', { error: downloadError });
          throw new Error(`Failed to download file from storage: ${downloadError.message}`);
        }
        
        if (!fileData) {
          logDebug('No file data received from storage');
          throw new Error('Could not retrieve file data from storage');
        }
        
        logDebug('File downloaded successfully from storage', { 
          fileSize: fileData.size,
          contentType: fileData.type
        });
        
        // Convert job parameters to JSON string
        const jobParametersStr = JSON.stringify(jobParameters);
        
        // Create the message to be signed (job parameters + timestamp)
        const message = jobParametersStr + timestamp;
        
        // Generate the signature using HMAC SHA256 with Deno's native crypto
        const key = new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET);
        const data = new TextEncoder().encode(message);
        
        // Using crypto.subtle.sign for HMAC SHA-256
        const signature = await crypto.subtle.sign(
          { name: "HMAC", hash: "SHA-256" },
          await crypto.subtle.importKey(
            "raw",
            key,
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"]
          ),
          data
        );
        
        // Convert the signature to hex string
        const signatureHex = Array.from(new Uint8Array(signature))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
          
        logDebug('Created signature for CloudConvert job', { signatureHex: signatureHex.substring(0, 10) + '...' });
        
        // Encode job parameters for URL
        const encodedJobParameters = encodeURIComponent(jobParametersStr);
        
        // Create the CloudConvert signed URL
        const signedUrl = `https://cloudconvert.com/convert?job=${encodedJobParameters}&expires=${timestamp}&signature=${signatureHex}`;
        
        logDebug('CloudConvert signed URL generated', { 
          url: signedUrl.substring(0, 100) + '...'
        });
        
        // First fetch the signed URL to get the upload form
        logDebug('Fetching CloudConvert form page from signed URL');
        const formPageResponse = await fetch(signedUrl);
        
        if (!formPageResponse.ok) {
          logDebug('Error fetching from signed URL', { 
            status: formPageResponse.status,
            statusText: formPageResponse.statusText
          });
          throw new Error(`Failed to fetch from signed URL: ${formPageResponse.status} ${formPageResponse.statusText}`);
        }
        
        // Extract form data from HTML response
        const htmlText = await formPageResponse.text();
        logDebug('Received HTML form page', { length: htmlText.length });
        
        // Extract form action URL using regex
        const formActionMatch = htmlText.match(/form[^>]*action="([^"]+)"/);
        if (!formActionMatch || !formActionMatch[1]) {
          logDebug('Could not find form action URL in HTML response', { 
            htmlExcerpt: htmlText.substring(0, 200) + '...'
          });
          throw new Error('Could not extract upload form URL from CloudConvert response');
        }
        
        const uploadUrl = formActionMatch[1];
        logDebug('Extracted upload URL from form', { uploadUrl });
        
        // Extract form fields using regex
        const formDataFields: Record<string, string> = {};
        const inputRegex = /<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"[^>]*>/g;
        let match;
        
        while ((match = inputRegex.exec(htmlText)) !== null) {
          const [_, name, value] = match;
          if (name && name !== 'file') {
            formDataFields[name] = value;
          }
        }
        
        logDebug('Extracted form fields for upload', { fields: Object.keys(formDataFields) });
        
        if (Object.keys(formDataFields).length === 0) {
          logDebug('No form fields found in HTML response');
          throw new Error('Could not extract form fields from CloudConvert response');
        }
        
        // Create FormData for upload
        const uploadFormData = new FormData();
        
        // Add all extracted fields
        Object.entries(formDataFields).forEach(([key, value]) => {
          uploadFormData.append(key, value);
        });
        
        // Add the file to the form
        uploadFormData.append('file', new File([fileData], fileName, { type: fileType }));
        
        logDebug('Uploading file to CloudConvert', { 
          uploadUrl,
          formFields: Object.keys(formDataFields),
          fileSize: fileData.size
        });
        
        // Upload the file to CloudConvert
        const uploadResponse = await fetch(uploadUrl, {
          method: 'POST',
          body: uploadFormData
        });
        
        if (!uploadResponse.ok) {
          let errorText = '';
          try {
            errorText = await uploadResponse.text();
          } catch (e) {
            errorText = 'Could not read error response';
          }
          
          logDebug('Error uploading file to CloudConvert', { 
            status: uploadResponse.status,
            statusText: uploadResponse.statusText,
            errorText: errorText
          });
          throw new Error(`File upload to CloudConvert failed: ${uploadResponse.status} ${uploadResponse.statusText}`);
        }
        
        // The upload should redirect to a results page
        const resultPageUrl = uploadResponse.url;
        logDebug('Upload successful, redirected to result page', { resultPageUrl });
        
        // Wait for the conversion to complete - poll the result page periodically
        logDebug('Waiting for conversion to complete, polling result page');
        let convertedFileUrl = null;
        let attempts = 0;
        const MAX_ATTEMPTS = 30;
        
        while (!convertedFileUrl && attempts < MAX_ATTEMPTS) {
          attempts++;
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds between checks
          
          // Fetch the result page
          const resultPageResponse = await fetch(resultPageUrl);
          
          if (!resultPageResponse.ok) {
            logDebug('Error checking result page', { 
              status: resultPageResponse.status,
              attempt: attempts
            });
            continue;
          }
          
          const resultPageHtml = await resultPageResponse.text();
          logDebug('Retrieved result page', { 
            attempt: attempts,
            htmlLength: resultPageHtml.length
          });
          
          // Look for download link in the result page
          const downloadLinkMatch = resultPageHtml.match(/href="(https:\/\/storage\.cloudconvert\.com\/[^"]+)"/);
          
          if (downloadLinkMatch && downloadLinkMatch[1]) {
            convertedFileUrl = downloadLinkMatch[1];
            logDebug('Found download URL on result page', { 
              url: convertedFileUrl,
              attempt: attempts
            });
            break;
          } else {
            // Check for an alternative download button format
            const altDownloadMatch = resultPageHtml.match(/data-url="(https:\/\/storage\.cloudconvert\.com\/[^"]+)"/);
            if (altDownloadMatch && altDownloadMatch[1]) {
              convertedFileUrl = altDownloadMatch[1];
              logDebug('Found alternative download URL format', { 
                url: convertedFileUrl,
                attempt: attempts
              });
              break;
            }
            
            logDebug('No download URL found yet, will retry', { attempt: attempts });
          }
        }
        
        if (!convertedFileUrl) {
          logDebug('Max attempts reached without finding download URL', {
            htmlExcerpt: resultPageHtml ? resultPageHtml.substring(0, 500) : 'No result page HTML'
          });
          throw new Error('Could not find download URL after maximum attempts');
        }
        
        // Download the converted file
        logDebug('Downloading converted file', { url: convertedFileUrl });
        const convertedFileResponse = await fetch(convertedFileUrl);
        
        if (!convertedFileResponse.ok) {
          logDebug('Error downloading converted file', { 
            status: convertedFileResponse.status,
            statusText: convertedFileResponse.statusText
          });
          throw new Error(`Failed to download converted file: ${convertedFileResponse.status} ${convertedFileResponse.statusText}`);
        }
        
        // Get the file as ArrayBuffer and convert to base64
        const fileBuffer = await convertedFileResponse.arrayBuffer();
        const base64Data = base64Encode(new Uint8Array(fileBuffer));
        
        logDebug('File conversion and download complete', { 
          base64Length: base64Data.length,
          estimatedSize: `${(base64Data.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
        });
        
        // Clean up the temporary file from storage
        try {
          const { error: deleteError } = await supabaseAdmin
            .storage
            .from('temp_audio')
            .remove([filePath]);
          
          if (deleteError) {
            console.warn('Warning: Could not delete temporary file:', deleteError);
          }
        } catch (cleanupError) {
          console.warn('Warning: Error during file cleanup:', cleanupError);
        }
        
        // Return the base64 data
        return new Response(
          JSON.stringify({
            success: true,
            message: "CloudConvert server-side processing complete using Signed URL",
            base64Data: base64Data,
            jobId: jobId
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
        
      } catch (storageError: any) {
        logDebug('Error in storage processing mode', { error: storageError.message });
        throw new Error(`Storage processing failed: ${storageError.message}`);
      }
    } else {
      // Legacy client-side mode (Signed URL generation for client-side upload)
      logDebug('Using legacy client-side signed URL mode');
      
      // Convert job parameters to JSON string
      const jobParametersStr = JSON.stringify(jobParameters);
      
      // Create the message to be signed (job parameters + timestamp)
      const message = jobParametersStr + timestamp;
      
      // Generate the signature using HMAC SHA256 with Deno's native crypto
      const key = new TextEncoder().encode(CLOUDCONVERT_SIGNING_SECRET);
      const data = new TextEncoder().encode(message);
      
      // Using crypto.subtle.sign for HMAC SHA-256
      const signature = await crypto.subtle.sign(
        { name: "HMAC", hash: "SHA-256" },
        await crypto.subtle.importKey(
          "raw",
          key,
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"]
        ),
        data
      );
      
      // Convert the signature to hex string
      const signatureHex = Array.from(new Uint8Array(signature))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      // Encode job parameters for URL
      const encodedJobParameters = encodeURIComponent(jobParametersStr);
      
      // Create the CloudConvert signed URL
      const signedUrl = `https://cloudconvert.com/convert?job=${encodedJobParameters}&expires=${timestamp}&signature=${signatureHex}`;
      
      logDebug('CloudConvert signed URL generated successfully', { 
        url: signedUrl.substring(0, 100) + '...',
        jobId
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: "CloudConvert signed URL created successfully",
          signedUrl: signedUrl,
          jobId: jobId
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
  } catch (error: any) {
    logDebug('Error in convert-audio function', { 
      error: error.message,
      stack: error.stack
    });
    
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
