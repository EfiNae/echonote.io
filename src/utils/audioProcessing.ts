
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
              totalChunks: audioChunks.length
            });
          }
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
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
  const CHUNK_SIZE = 256 * 1024; // 256KB chunks
  const totalChunks = Math.ceil(audioBlob.size / CHUNK_SIZE);
  let base64Audio = '';

  console.log('Starting chunked audio processing:', {
    totalSize: `${(audioBlob.size / 1024 / 1024).toFixed(2)}MB`,
    chunkSize: `${(CHUNK_SIZE / 1024).toFixed(2)}KB`,
    totalChunks
  });

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, audioBlob.size);
    const chunk = audioBlob.slice(start, end);
    
    const base64Chunk = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        console.log(`Processed chunk ${i + 1}/${totalChunks}`, {
          chunkSize: `${(chunk.size / 1024).toFixed(2)}KB`,
          base64Length: base64.length
        });
        resolve(base64);
      };
      reader.readAsDataURL(chunk);
    });

    base64Audio += base64Chunk;
  }

  console.log('Audio processing complete', {
    finalBase64Length: base64Audio.length,
    estimatedSize: `${(base64Audio.length * 0.75 / 1024 / 1024).toFixed(2)}MB`
  });

  return base64Audio;
};

