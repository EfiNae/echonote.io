
import { encode } from '@/utils/base64Utils';
import { UserProfile } from '@/types/notes';

export const handleFileTranscription = async (
  audioBlob: Blob,
  profile: UserProfile | null
): Promise<{
  transcription: string;
  summary: string;
  title: string;
  language: string;
  isRTL: boolean;
}> => {
  try {
    console.log("Converting audio blob to base64...", { 
      audioSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
      audioType: audioBlob.type
    });

    // Convert audio blob to base64
    const audioBase64 = await encode(audioBlob);
    console.log("Audio converted to base64", { base64Length: audioBase64.length });

    // Extract user context from profile if available
    const userContext = profile?.user_context || "";
    
    console.log("Sending audio to transcribe-audio function...");
    
    // Call Supabase edge function
    const response = await fetch(`${process.env.SUPABASE_FUNCTIONS_URL || 'https://fcsgjkojljmwwbeohdup.supabase.co/functions/v1'}/transcribe-audio`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjc2dqa29qbGptd3diZW9oZHVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDA1MjE4ODksImV4cCI6MjA1NjA5Nzg4OX0.IXdNjRnjWycpaxTrUgSnlGq-IjiIIgpdHZ4Nr8h7dro'}`
      },
      body: JSON.stringify({
        audioData: audioBase64,
        fileType: 'audio/mp3',
        originalMimeType: audioBlob.type,
        userContext
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Transcribe API error:", { status: response.status, body: errorBody });
      throw new Error(`Transcription failed with status ${response.status}: ${errorBody}`);
    }

    const data = await response.json();
    console.log("Transcription response:", { 
      transcriptionLength: data.transcription?.length || 0,
      summaryLength: data.summary?.length || 0,
      title: data.title || "No title returned",
      language: data.language, 
      isRTL: data.is_rtl,
      processingDetails: data.processingDetails
    });
    
    return {
      transcription: data.transcription,
      summary: data.summary,
      title: data.title || `Meeting Note ${new Date().toLocaleString()}`, // Use returned title or fallback
      language: data.language || 'en',
      isRTL: data.is_rtl || false
    };
  } catch (error) {
    console.error("Error transcribing audio:", error);
    throw error;
  }
};
