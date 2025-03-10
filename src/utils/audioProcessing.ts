
export const processAudioInChunks = async (audioBlob: Blob): Promise<string> => {
  console.log('Starting audio processing with blob:', {
    size: audioBlob.size,
    type: audioBlob.type
  });

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      try {
        if (!reader.result) {
          throw new Error('Failed to read audio file');
        }

        const base64Audio = (reader.result as string).split(',')[1];
        console.log('Audio processing complete', {
          base64Length: base64Audio.length,
          sampleStart: base64Audio.substring(0, 100), // Log the start of the base64 string
          sampleEnd: base64Audio.substring(base64Audio.length - 100) // Log the end of the base64 string
        });

        // Validate base64 string
        try {
          atob(base64Audio); // Test if the base64 string is valid
          resolve(base64Audio);
        } catch (e) {
          console.error('Invalid base64 string:', e);
          reject(new Error('Invalid base64 encoding'));
        }
      } catch (error) {
        console.error('Error in processAudioInChunks:', error);
        reject(error);
      }
    };

    reader.onerror = (error) => {
      console.error('Error reading audio file:', error);
      reject(error);
    };

    reader.readAsDataURL(audioBlob);
  });
};
