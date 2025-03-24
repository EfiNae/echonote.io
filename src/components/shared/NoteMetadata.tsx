
import React from 'react';
import { PlayCircle, Calendar, Globe } from 'lucide-react';
import { Card } from '@/components/ui/card';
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
  const displayLanguage = language || (isRTL ? 'Hebrew' : 'English');
  
  return (
    <div className={`flex ${isRTL ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-wrap items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
        {hasAudio && onPlayAudio && (
          <Button 
            onClick={onPlayAudio}
            variant="outline"
            size="sm"
            className="flex items-center text-xs"
          >
            <PlayCircle size={14} className={isRTL ? 'ml-1.5' : 'mr-1.5'} />
            <span>Play Recording</span>
          </Button>
        )}
        
        <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0 flex items-center gap-1">
          <Calendar size={12} />
          {displayDate}
        </Card>
        
        <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0 flex items-center gap-1">
          <Globe size={12} />
          {isRTL ? 'Hebrew' : displayLanguage}
        </Card>
      </div>
    </div>
  );
};

export default NoteMetadata;
