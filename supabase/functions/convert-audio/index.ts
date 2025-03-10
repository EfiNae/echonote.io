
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
    
    const body = await req.json().catch(err => {
      console.error('Error parsing request body:', err)
      throw new Error('Invalid request body')
    })
    
    const { fileData, fileName, fileType } = body
    
    console.log('Starting file conversion:', {
      fileName: fileName || 'unnamed',
      fileType: fileType || 'unknown',
      fileDataLength: fileData ? fileData.length : 'missing'
    })

    if (!fileData) {
      throw new Error('No file data provided')
    }

    if (!fileName) {
      console.warn('No file name provided, using default')
    }

    if (!fileType) {
      console.warn('No file type provided, using default')
    }

    // Clean the base64 string (remove data URL prefix if present)
    const base64Data = fileData.includes('base64,') 
      ? fileData.split('base64,')[1] 
      : fileData
    
    // Check API key availability
    const apiKey = Deno.env.get('CLOUDCONVERT_API_KEY')
    if (!apiKey) {
      console.error('CloudConvert API key not configured')
      throw new Error('CloudConvert API key not configured')
    }

    console.log('Creating a job using FileImport endpoint')
    
    // Step 1: Get upload URL from CloudConvert
    const importResponse = await fetch('https://api.cloudconvert.com/v2/import/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    }).catch(err => {
      console.error('Error getting upload URL:', err)
      throw new Error(`Failed to get upload URL: ${err.message}`)
    })
    
    if (!importResponse.ok) {
      const errorText = await importResponse.text()
      console.error('CloudConvert import endpoint error:', errorText)
      throw new Error(`CloudConvert import failed: ${errorText}`)
    }
    
    const importData = await importResponse.json()
    console.log('Import job created successfully:', importData.data?.id || 'no ID returned')
    
    if (!importData.data || !importData.data.url || !importData.data.form) {
      console.error('Invalid response from import endpoint:', JSON.stringify(importData))
      throw new Error('Invalid response from import endpoint')
    }
    
    // Step 2: Upload the file to the provided URL
    // Convert base64 to a Blob
    const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0))
    const blob = new Blob([binaryData], { type: fileType || 'application/octet-stream' })
    
    const uploadFormData = new FormData()
    
    // Add form parameters from the import response
    if (importData.data.form && importData.data.form.parameters) {
      for (const [key, value] of Object.entries(importData.data.form.parameters)) {
        if (value !== null && value !== undefined) {
          uploadFormData.append(key, value.toString())
        }
      }
    }
    
    uploadFormData.append('file', blob, fileName || 'file')
    
    console.log('Uploading file to CloudConvert...')
    const uploadResponse = await fetch(importData.data.url, {
      method: 'POST',
      body: uploadFormData
    }).catch(err => {
      console.error('Error uploading file:', err)
      throw new Error(`File upload failed: ${err.message}`)
    })
    
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text()
      console.error('File upload error:', errorText)
      throw new Error(`File upload failed: ${errorText}`)
    }
    
    console.log('File uploaded successfully')
    
    // Step 3: Create the conversion task
    const inputFormat = fileType ? fileType.split('/')[1] : 'mp4'
    console.log('Creating conversion task with input format:', inputFormat)
    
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
        input_format: inputFormat,
        output_format: 'mp3',
        engine: 'ffmpeg',
        options: {
          audio_codec: 'mp3',
          audio_bitrate: '128',
          audio_channels: '2'
        }
      })
    }).catch(err => {
      console.error('Error creating conversion task:', err)
      throw new Error(`CloudConvert conversion creation failed: ${err.message}`)
    })
    
    if (!convertResponse.ok) {
      const errorText = await convertResponse.text()
      console.error('CloudConvert conversion error:', errorText)
      throw new Error(`CloudConvert conversion failed: ${errorText}`)
    }
    
    const convertData = await convertResponse.json()
    if (!convertData.data || !convertData.data.id) {
      console.error('Invalid conversion response:', JSON.stringify(convertData))
      throw new Error('Invalid conversion task response')
    }
    
    console.log('Conversion task created:', convertData.data.id)
    
    // Step 4: Wait for the conversion to complete
    let isComplete = false
    let attempts = 0
    const maxAttempts = 30
    let convertedFileUrl = null
    
    while (!isComplete && attempts < maxAttempts) {
      attempts++
      
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      console.log(`Checking task status, attempt ${attempts}...`)
      const statusResponse = await fetch(`https://api.cloudconvert.com/v2/tasks/${convertData.data.id}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      }).catch(err => {
        console.warn(`Error checking task status (attempt ${attempts}):`, err)
        return { ok: false }
      })
      
      if (!statusResponse.ok) {
        console.warn(`Error checking task status (attempt ${attempts}):`, await statusResponse.text().catch(() => 'Unknown error'))
        continue
      }
      
      const statusData = await statusResponse.json().catch(err => {
        console.warn(`Error parsing status response (attempt ${attempts}):`, err)
        return null
      })
      
      if (!statusData || !statusData.data) {
        console.warn(`Invalid status response (attempt ${attempts})`)
        continue
      }
      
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
    
    // Step 5: Download the converted file
    console.log('Downloading converted file')
    
    const fileResponse = await fetch(convertedFileUrl).catch(err => {
      console.error('Error downloading converted file:', err)
      throw new Error(`Failed to download converted file: ${err.message}`)
    })
    
    if (!fileResponse.ok) {
      console.error('Failed to download converted file:', await fileResponse.text().catch(() => 'Unknown error'))
      throw new Error('Failed to download converted file')
    }
    
    const fileBuffer = await fileResponse.arrayBuffer().catch(err => {
      console.error('Error reading file buffer:', err)
      throw new Error(`Failed to read converted file: ${err.message}`)
    })
    
    // Step 6: Convert to base64 and return
    let fileBase64
    try {
      fileBase64 = btoa(String.fromCharCode(...new Uint8Array(fileBuffer)))
    } catch (err) {
      console.error('Error converting to base64:', err)
      throw new Error(`Failed to convert file to base64: ${err.message}`)
    }
    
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
        error: error.message || 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
