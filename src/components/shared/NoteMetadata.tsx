
import React from 'react';
import { PlayCircle, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NoteMetadataProps {
  date: string;
  language?: string;
  isRTL: boolean;
  hasAudio: boolean;
  onPlayAudio?: () => void;
}

const NoteMetadata: React.FC<NoteMetadataProps> = ({
  date,
  language,
  isRTL,
  hasAudio,
  onPlayAudio
}) => {
  // Safeguard display values
  const displayDate = date || 'Unknown date';
  
  return (
    <div className={`flex items-center ${isRTL ? 'justify-end' : 'justify-start'} text-xs text-gray-500`}>
      {hasAudio && onPlayAudio && (
        <Button 
          onClick={onPlayAudio}
          variant="outline"
          size="sm"
          className="flex items-center text-xs mr-2"
        >
          <PlayCircle size={14} className={isRTL ? 'ml-1.5' : 'mr-1.5'} />
          <span>Play Recording</span>
        </Button>
      )}
      
      <div className="flex items-center">
        <Calendar size={12} className="mr-1" />
        <span>{displayDate}</span>
        {language && (
          <span className="ml-2 bg-gray-100 px-1.5 py-0.5 rounded-sm">{isRTL ? 'HE' : language}</span>
        )}
      </div>
    </div>
  );
};

export default NoteMetadata;
