
import { PaperclipIcon, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
  attachedNotesCount?: number;
  maxNotes?: number;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ 
  title, 
  onAttachNotes, 
  attachedNotesCount = 0,
  maxNotes = 3
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  const isMaxNotesReached = attachedNotesCount >= maxNotes;

  return (
    <div className={`p-4 border-b ${isDarkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
      <div className="flex justify-between items-center">
        <div>
          <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>{title}</h2>
          {attachedNotesCount > 0 && (
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {attachedNotesCount} note{attachedNotesCount !== 1 ? 's' : ''} attached
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isDarkMode ? "outline" : "outline"}
                size="sm"
                className={`flex items-center gap-1 ${isDarkMode ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : ''} ${isMaxNotesReached ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={!isMaxNotesReached ? onAttachNotes : undefined}
                disabled={isMaxNotesReached}
              >
                <PaperclipIcon className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {attachedNotesCount > 0 ? `(${attachedNotesCount}/${maxNotes})` : 'Attach Notes'}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent className={isDarkMode ? 'bg-gray-700 text-white border-gray-600' : ''}>
              {isMaxNotesReached 
                ? `Maximum of ${maxNotes} notes already attached` 
                : `Attach up to ${maxNotes - attachedNotesCount} more notes`}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

export default ChatHeader;
