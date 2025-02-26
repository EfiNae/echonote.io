
export const extractAudioFromVideo = async (file: File): Promise<Blob> => {
  console.log('Extracting audio from video...');
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  const audio = document.createElement('audio');
  const mediaSource = URL.createObjectURL(file);
  audio.src = mediaSource;
  
  return new Promise((resolve, reject) => {
    audio.onloadedmetadata = async () => {
      try {
        const mediaRecorder = new MediaRecorder(audioContext.createMediaStreamDestination().stream);
        const audioChunks: Blob[] = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunks.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
          URL.revokeObjectURL(mediaSource);
          resolve(audioBlob);
        };

        const track = audioContext.createMediaElementSource(audio);
        track.connect(audioContext.destination);
        
        mediaRecorder.start();
        audio.play();
        
        audio.onended = () => {
          mediaRecorder.stop();
          track.disconnect();
        };
      } catch (error) {
        URL.revokeObjectURL(mediaSource);
        reject(error);
      }
    };
    
    audio.onerror = (error) => {
      URL.revokeObjectURL(mediaSource);
      reject(error);
    };
  });
};

export const processAudioInChunks = async (audioBlob: Blob): Promise<string> => {
  const CHUNK_SIZE = 256 * 1024; // 256KB chunks
  const totalChunks = Math.ceil(audioBlob.size / CHUNK_SIZE);
  let base64Audio = '';

  console.log(`Processing audio in ${totalChunks} chunks...`);

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, audioBlob.size);
    const chunk = audioBlob.slice(start, end);
    
    const base64Chunk = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.readAsDataURL(chunk);
    });

    base64Audio += base64Chunk;
    console.log(`Processed chunk ${i + 1}/${totalChunks}`);
  }

  return base64Audio;
};

