
import "https://deno.land/x/xhr@0.1.0/mod.ts"
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { fileData, fileName, fileType } = await req.json()
    
    console.log('Starting file conversion:', {
      fileName,
      fileType,
      fileDataLength: fileData.length
    })

    if (!fileData) {
      throw new Error('No file data provided')
    }

    // Clean the base64 string (remove data URL prefix if present)
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData
    
    // Creating an import job in CloudConvert
    const apiKey = Deno.env.get('CLOUDCONVERT_API_KEY')
    if (!apiKey) {
      throw new Error('CloudConvert API key not configured')
    }

    console.log('Creating import job in CloudConvert')
    
    // Step 1: Create the job
    const jobResponse = await fetch('https://api.cloudconvert.com/v2/jobs', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tasks: {
          'upload-file': {
            operation: 'import/upload'
          },
          'convert-file': {
            operation: 'convert',
            input: 'upload-file',
            output_format: 'mp3',
            engine: 'ffmpeg',
            audio_codec: 'mp3',
            audio_bitrate: '128',
            audio_channels: '2'
          },
          'export-file': {
            operation: 'export/url',
            input: 'convert-file'
          }
        }
      })
    })

    if (!jobResponse.ok) {
      const error = await jobResponse.text()
      console.error('CloudConvert job creation error:', error)
      throw new Error(`CloudConvert job creation failed: ${error}`)
    }

    const jobData = await jobResponse.json()
    const uploadTask = jobData.data.tasks.find(task => task.name === 'upload-file')
    
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      throw new Error('Upload task information not found in response')
    }

    // Step 2: Upload the file
    console.log('Uploading file to CloudConvert')
    
    const formData = new FormData()
    
    // Add form parameters from the upload task
    for (const [key, value] of Object.entries(uploadTask.result.form.parameters)) {
      formData.append(key, value as string)
    }
    
    // Convert base64 to a Blob
    const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0))
    const blob = new Blob([binaryData], { type: fileType })
    
    formData.append('file', blob, fileName)
    
    const uploadResponse = await fetch(uploadTask.result.form.url, {
      method: 'POST',
      body: formData
    })
    
    if (!uploadResponse.ok) {
      const error = await uploadResponse.text()
      console.error('CloudConvert file upload error:', error)
      throw new Error(`CloudConvert file upload failed: ${error}`)
    }
    
    // Step 3: Wait for the job to complete
    console.log('Waiting for conversion to complete')
    
    const jobId = jobData.data.id
    let isComplete = false
    let resultUrl = null
    let attempts = 0
    const maxAttempts = 30 // Maximum number of polling attempts
    
    while (!isComplete && attempts < maxAttempts) {
      attempts++
      
      await new Promise(resolve => setTimeout(resolve, 2000)) // Poll every 2 seconds
      
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      })
      
      if (!statusResponse.ok) {
        console.error(`Error checking job status (attempt ${attempts}):`, await statusResponse.text())
        continue
      }
      
      const statusData = await statusResponse.json()
      
      // Check if the export task is completed
      const exportTask = statusData.data.tasks.find(task => task.name === 'export-file')
      
      if (exportTask && exportTask.status === 'finished' && exportTask.result && exportTask.result.files) {
        isComplete = true
        resultUrl = exportTask.result.files[0].url
      } else if (statusData.data.status === 'error') {
        throw new Error(`Conversion failed: ${JSON.stringify(statusData.data.tasks)}`)
      }
    }
    
    if (!resultUrl) {
      throw new Error(`Conversion timed out or failed after ${attempts} attempts`)
    }
    
    // Step 4: Download the converted file
    console.log('Downloading converted file')
    
    const fileResponse = await fetch(resultUrl)
    
    if (!fileResponse.ok) {
      throw new Error(`Failed to download converted file: ${await fileResponse.text()}`)
    }
    
    const fileBuffer = await fileResponse.arrayBuffer()
    const fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)))
    
    console.log('Conversion completed successfully')
    
    return new Response(
      JSON.stringify({
        success: true,
        convertedFile: fileBase64,
        mimeType: 'audio/mp3'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
    
  } catch (error) {
    console.error('Error in convert-audio function:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
