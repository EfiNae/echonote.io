
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const transcribeAudio = async (
  audioData: string,
  profile: UserProfile,
  mimeType: string = 'audio/mpeg',
  originalMimeType: string = 'audio/mpeg'
): Promise<{ transcription: string; summary: string; language: string; isRTL: boolean; title: string }> => {
  console.log('Sending to transcription service', {
    base64Length: audioData.length,
    estimatedSize: `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
    mimeType: mimeType,
    timestamp: new Date().toISOString()
  });

  try {
    // Call the transcription edge function
    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: {
        audioData: audioData,
        fileType: mimeType,
        originalMimeType: originalMimeType,
        estimatedSize: `${(audioData.length * 0.75 / 1024 / 1024).toFixed(2)}MB`,
        userContext: profile.user_context || '' // Pass user context for more personalized summaries
      }
    });

    if (error) {
      console.error('Transcription service error:', error);
      throw error;
    }

    if (!data?.transcription) {
      console.error('Invalid response from transcription service:', data);
      throw new Error('No transcription received from service');
    }

    // Allow for missing summary in case of errors, but provide a fallback message
    if (!data?.summary) {
      console.warn('No summary received from service, creating a fallback message');
      data.summary = 'Summary generation failed. Please try again or manually review the transcription.';
    }

    // Clean the title if provided, or use a default
    const cleanTitle = data.title ? 
      cleanTitleText(data.title) : 
      `Meeting Note ${new Date().toLocaleString()}`;

    console.log('Transcription complete', {
      transcriptionLength: data.transcription.length,
      summaryLength: data.summary.length,
      language: data.language || 'en',
      isRTL: data.isRTL || false,
      title: cleanTitle,
      model: data.processingDetails?.model || 'gpt-4o-mini',
      timestamp: new Date().toISOString()
    });

    return {
      transcription: data.transcription,
      summary: data.summary,
      title: cleanTitle,
      language: data.language || 'en',
      isRTL: data.isRTL || false
    };
  } catch (error: any) {
    console.error('Error in transcription step:', error);
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Cleans title text by removing markdown formatting and prefixes
 * @param titleText The raw title text
 * @returns A clean plain text title
 */
function cleanTitleText(titleText: string): string {
  if (!titleText) {
    return `Meeting Note ${new Date().toLocaleString()}`;
  }
  
  // Remove any markdown formatting (**, ##, etc.)
  let cleanedTitle = titleText.replace(/(\*\*|\*|__|_|##|#)/g, '');
  
  // Remove any "Title:" prefix if present
  cleanedTitle = cleanedTitle.replace(/^Title:\s*/i, '');
  
  // Trim any extra whitespace
  cleanedTitle = cleanedTitle.trim();
  
  // If the title is empty after cleaning, provide a default
  if (!cleanedTitle) {
    cleanedTitle = `Meeting Note ${new Date().toLocaleString()}`;
  }
  
  return cleanedTitle;
}
