
import React from 'react';
import { PlayCircle, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface NoteMetadataProps {
  date: string;
  language?: string;
  isRTL: boolean;
  hasAudio: boolean;
  onPlayAudio?: () => void;
}

const NoteMetadata: React.FC<NoteMetadataProps> = ({
  date,
  isRTL,
  hasAudio,
  onPlayAudio
}) => {
  // Safeguard display values
  const displayDate = date || 'Unknown date';
  
  return (
    <div className={`flex items-center ${isRTL ? 'justify-end' : 'justify-start'} text-xs text-gray-500`}>
      <div className="flex items-center gap-2">
        {hasAudio && onPlayAudio && (
          <Button 
            onClick={onPlayAudio}
            variant="outline"
            size="sm"
            className="flex items-center text-xs bg-indigo-50 border-indigo-100 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800 rounded-full px-2.5 py-1"
          >
            <PlayCircle size={14} className={isRTL ? 'ml-1' : 'mr-1'} />
            <span>Play Recording</span>
          </Button>
        )}
        
        <Badge variant="outline" className="bg-gray-50 text-gray-600 rounded-full font-normal">
          <Calendar size={12} className="mr-1 text-gray-500" />
          <span>{displayDate}</span>
        </Badge>
      </div>
    </div>
  );
};

export default NoteMetadata;
