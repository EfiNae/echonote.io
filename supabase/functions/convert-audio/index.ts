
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
    console.log('convert-audio function invoked')
    
    const { fileData, fileName, fileType } = await req.json()
    
    console.log('Starting file conversion:', {
      fileName,
      fileType,
      fileDataLength: fileData ? fileData.length : 'missing'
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
      console.error('CloudConvert API key not configured')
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
      const errorText = await jobResponse.text()
      console.error('CloudConvert job creation error:', errorText)
      throw new Error(`CloudConvert job creation failed: ${errorText}`)
    }

    const jobData = await jobResponse.json()
    console.log('Job created successfully:', jobData.data.id)
    
    const uploadTask = jobData.data.tasks.find(task => task.name === 'upload-file')
    
    if (!uploadTask || !uploadTask.result || !uploadTask.result.form) {
      console.error('Upload task information not found in response:', JSON.stringify(jobData))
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
      const errorText = await uploadResponse.text()
      console.error('CloudConvert file upload error:', errorText)
      throw new Error(`CloudConvert file upload failed: ${errorText}`)
    }
    
    console.log('File uploaded successfully')
    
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
        const errorText = await statusResponse.text()
        console.error(`Error checking job status (attempt ${attempts}):`, errorText)
        continue
      }
      
      const statusData = await statusResponse.json()
      console.log(`Job status (attempt ${attempts}):`, statusData.data.status)
      
      // Check if the export task is completed
      const exportTask = statusData.data.tasks.find(task => task.name === 'export-file')
      const convertTask = statusData.data.tasks.find(task => task.name === 'convert-file')
      
      if (exportTask && exportTask.status === 'finished' && exportTask.result && exportTask.result.files) {
        isComplete = true
        resultUrl = exportTask.result.files[0].url
        console.log('Conversion completed, result URL:', resultUrl)
      } else if (statusData.data.status === 'error' || (convertTask && convertTask.status === 'error')) {
        const taskErrors = statusData.data.tasks
          .filter(task => task.status === 'error' && task.message)
          .map(task => `${task.name}: ${task.message}`)
          .join('; ')
        
        console.error('Conversion failed:', taskErrors || JSON.stringify(statusData.data.tasks))
        throw new Error(`Conversion failed: ${taskErrors || 'Unknown error'}`)
      }
    }
    
    if (!resultUrl) {
      console.error(`Conversion timed out after ${attempts} attempts`)
      throw new Error(`Conversion timed out or failed after ${attempts} attempts`)
    }
    
    // Step 4: Download the converted file
    console.log('Downloading converted file')
    
    const fileResponse = await fetch(resultUrl)
    
    if (!fileResponse.ok) {
      const errorText = await fileResponse.text()
      console.error('Failed to download converted file:', errorText)
      throw new Error(`Failed to download converted file: ${errorText}`)
    }
    
    const fileBuffer = await fileResponse.arrayBuffer()
    const fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)))
    
    console.log('Conversion completed successfully, file size:', fileBuffer.byteLength)
    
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
