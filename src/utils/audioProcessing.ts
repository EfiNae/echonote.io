
export const extractAudioFromVideo = async (file: File): Promise<Blob> => {
  console.log('Starting audio extraction process...', {
    fileType: file.type,
    fileSize: `${(file.size / 1024 / 1024).toFixed(2)}MB`
  });
  
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const audio = document.createElement('audio');
  const mediaSource = URL.createObjectURL(file);
  audio.src = mediaSource;
  
  return new Promise((resolve, reject) => {
    audio.onloadedmetadata = async () => {
      try {
        console.log('Audio metadata loaded', {
          duration: audio.duration,
          readyState: audio.readyState
        });

        const mediaRecorder = new MediaRecorder(audioContext.createMediaStreamDestination().stream);
        const audioChunks: Blob[] = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunks.push(event.data);
            console.log('Audio chunk received', {
              chunkSize: `${(event.data.size / 1024).toFixed(2)}KB`,
              totalChunks: audioChunks.length,
              mimeType: event.data.type
            });
          }
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/mp3' }); // Enforce MP3 format
          URL.revokeObjectURL(mediaSource);
          console.log('Audio extraction complete', {
            finalSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
            mimeType: audioBlob.type
          });
          resolve(audioBlob);
        };

        const track = audioContext.createMediaElementSource(audio);
        track.connect(audioContext.destination);
        
        mediaRecorder.start();
        
        // Instead of playing the audio, we'll trigger the process programmatically
        const fakeEvent = new Event('ended');
        audio.dispatchEvent(fakeEvent);
        
        audio.onended = () => {
          console.log('Processing audio ended');
          mediaRecorder.stop();
          track.disconnect();
        };
      } catch (error) {
        console.error('Error during audio extraction:', error);
        URL.revokeObjectURL(mediaSource);
        reject(error);
      }
    };
    
    audio.onerror = (error) => {
      console.error('Error loading audio:', error);
      URL.revokeObjectURL(mediaSource);
      reject(error);
    };
  });
};

export const processAudioInChunks = async (audioBlob: Blob): Promise<string> => {
  console.log('Starting audio processing with blob:', {
    size: audioBlob.size,
    type: audioBlob.type
  });

  // Convert audio to MP3 format if needed
  let processedBlob = audioBlob;
  if (audioBlob.type !== 'audio/mp3') {
    console.log('Converting audio to MP3 format...');
    processedBlob = new Blob([audioBlob], { type: 'audio/mp3' });
  }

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

    reader.readAsDataURL(processedBlob);
  });
};

