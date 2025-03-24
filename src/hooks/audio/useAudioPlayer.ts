
import { useRef } from 'react';

export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playAudio = async (audioUrl: string | null) => {
    if (audioUrl) {
      console.log('Playing audio from URL:', audioUrl);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      await audio.play();
    }
  };

  return {
    audioRef,
    playAudio
  };
}
