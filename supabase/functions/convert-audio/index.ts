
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

    console.log('Creating a job using FileImport instead of direct tasks API')
    
    // Create upload-included job using v2/import/url endpoint
    // This uses fewer API permissions than the jobs API
    const formData = new FormData()
    
    // Convert base64 to a Blob
    const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0))
    const blob = new Blob([binaryData], { type: fileType })
    
    formData.append('file', blob, fileName)
    formData.append('output_format', 'mp3')
    
    console.log('Uploading file directly to CloudConvert import endpoint')
    
    const importResponse = await fetch('https://api.cloudconvert.com/v2/import/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })
    
    if (!importResponse.ok) {
      const errorText = await importResponse.text()
      console.error('CloudConvert import endpoint error:', errorText)
      throw new Error(`CloudConvert import failed: ${errorText}`)
    }
    
    const importData = await importResponse.json()
    console.log('Import job created successfully')
    
    if (!importData.data || !importData.data.url || !importData.data.form) {
      console.error('Invalid response from import endpoint:', JSON.stringify(importData))
      throw new Error('Invalid response from import endpoint')
    }
    
    // Upload the file to the provided URL
    const uploadFormData = new FormData()
    
    // Add form parameters from the import response
    for (const [key, value] of Object.entries(importData.data.form.parameters || {})) {
      uploadFormData.append(key, value as string)
    }
    
    uploadFormData.append('file', blob, fileName)
    
    const uploadResponse = await fetch(importData.data.url, {
      method: 'POST',
      body: uploadFormData
    })
    
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text()
      console.error('File upload error:', errorText)
      throw new Error(`File upload failed: ${errorText}`)
    }
    
    console.log('File uploaded successfully')
    
    // Create the conversion task
    const convertResponse = await fetch('https://api.cloudconvert.com/v2/convert', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        import: {
          id: importData.data.id
        },
        input_format: fileType.split('/')[1],
        output_format: 'mp3',
        engine: 'ffmpeg',
        options: {
          audio_codec: 'mp3',
          audio_bitrate: '128',
          audio_channels: '2'
        }
      })
    })
    
    if (!convertResponse.ok) {
      const errorText = await convertResponse.text()
      console.error('CloudConvert conversion error:', errorText)
      throw new Error(`CloudConvert conversion failed: ${errorText}`)
    }
    
    const convertData = await convertResponse.json()
    console.log('Conversion task created:', convertData.data.id)
    
    // Wait for the conversion to complete
    let isComplete = false
    let attempts = 0
    const maxAttempts = 30
    let convertedFileUrl = null
    
    while (!isComplete && attempts < maxAttempts) {
      attempts++
      
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/tasks/${convertData.data.id}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      })
      
      if (!statusResponse.ok) {
        console.warn(`Error checking task status (attempt ${attempts}):`, await statusResponse.text())
        continue
      }
      
      const statusData = await statusResponse.json()
      console.log(`Conversion status (attempt ${attempts}):`, statusData.data.status)
      
      if (statusData.data.status === 'finished') {
        isComplete = true
        
        if (statusData.data.result && statusData.data.result.files && statusData.data.result.files.length > 0) {
          convertedFileUrl = statusData.data.result.files[0].url
          console.log('Conversion completed, result URL:', convertedFileUrl)
        } else {
          console.error('Conversion completed but no result file found:', JSON.stringify(statusData.data))
          throw new Error('Conversion completed but no result file found')
        }
      } else if (statusData.data.status === 'error') {
        console.error('Conversion failed:', statusData.data.message || 'Unknown error')
        throw new Error(`Conversion failed: ${statusData.data.message || 'Unknown error'}`)
      }
    }
    
    if (!convertedFileUrl) {
      console.error(`Conversion timed out after ${attempts} attempts`)
      throw new Error(`Conversion timed out after ${attempts} attempts`)
    }
    
    // Download the converted file
    console.log('Downloading converted file')
    
    const fileResponse = await fetch(convertedFileUrl)
    
    if (!fileResponse.ok) {
      console.error('Failed to download converted file:', await fileResponse.text())
      throw new Error('Failed to download converted file')
    }
    
    const fileBuffer = await fileResponse.arrayBuffer()
    const fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)))
    
    console.log('Conversion and download completed successfully, file size:', fileBuffer.byteLength)
    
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
