
import React from 'react';
import { PlayCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';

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
  return (
    <div className={`flex ${isRTL ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex items-center ${isRTL ? 'space-x-reverse space-x-3' : 'space-x-3'}`}>
        {hasAudio && (
          <button 
            onClick={onPlayAudio}
            className="flex items-center text-xs text-gray-700 bg-gray-100 rounded-full px-3 py-1 hover:bg-gray-200 transition-colors"
          >
            <PlayCircle size={14} className={isRTL ? 'ml-1.5' : 'mr-1.5'} />
            <span>Play Recording</span>
          </button>
        )}
        <Card className="text-xs text-gray-500 px-2 py-1 bg-gray-100 border-0">
          {date}
          {isRTL ? ' • HE' : language && ` • ${language.toUpperCase()}`}
        </Card>
      </div>
    </div>
  );
};

export default NoteMetadata;
