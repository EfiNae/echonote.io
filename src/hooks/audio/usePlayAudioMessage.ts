
import { useState } from 'react';
import { useAudioPlayer } from './useAudioPlayer';

export function usePlayAudioMessage() {
  const [isPlaying, setIsPlaying] = useState(false);
  const { playAudio, audioRef } = useAudioPlayer();
  
  const play = async (audioUrl: string) => {
    setIsPlaying(true);
    try {
      await playAudio(audioUrl);
      
      if (audioRef.current) {
        audioRef.current.onended = () => {
          setIsPlaying(false);
        };
      }
    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
    }
  };
  
  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
  };
  
  return {
    isPlaying,
    play,
    stop
  };
}
