
import { supabase } from '@/integrations/supabase/client';

/**
 * Saves an audio chunk to Supabase
 */
export const saveChunkToSupabase = async (
  chunk: Blob, 
  userId?: string
): Promise<void> => {
  try {
    const chunkBuffer = await chunk.arrayBuffer();
    const base64Chunk = btoa(
      String.fromCharCode(...new Uint8Array(chunkBuffer))
    );

    await supabase.functions.invoke('save-audio-chunk', {
      body: {
        chunk: base64Chunk,
        timestamp: Date.now(),
        userId
      }
    });
  } catch (error) {
    console.error('Error saving chunk:', error);
    throw error;
  }
};

/**
 * Retrieves a recording from Supabase
 */
export const getRecordingFromSupabase = async (userId?: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase.functions.invoke('get-recording', {
      body: { userId }
    });

    if (error) throw error;
    return data?.audioUrl || null;
  } catch (error) {
    console.error('Error retrieving recording:', error);
    throw error;
  }
};
