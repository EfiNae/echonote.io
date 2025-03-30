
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
  language,
  isRTL,
  hasAudio,
  onPlayAudio
}) => {
  // Safeguard display values
  const displayDate = date || 'Unknown date';
  
  return (
    <div className={`flex items-center ${isRTL ? 'justify-end' : 'justify-start'} text-xs text-muted-foreground gap-2`}>
      {hasAudio && onPlayAudio && (
        <Button 
          onClick={onPlayAudio}
          variant="outline"
          size="sm"
          className="flex items-center text-xs gap-1 h-7 bg-background/60 hover:bg-background/90 transition-colors rounded-full px-2.5"
        >
          <PlayCircle size={14} className="text-primary" />
          <span className="font-normal">Play</span>
        </Button>
      )}
      
      <Badge variant="outline" className="flex items-center gap-1 py-1 font-normal bg-background/50 border-border/50">
        <Calendar size={12} className="opacity-70" />
        <span>{displayDate}</span>
        {language && (
          <span className="ml-1 bg-muted px-1 py-0.5 rounded-sm">{isRTL ? 'HE' : language}</span>
        )}
      </Badge>
    </div>
  );
};

export default NoteMetadata;
