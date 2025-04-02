
import React, { useState } from 'react';
import { Paperclip, Trash2, ChevronDown, ChevronUp, PlusCircle, FileStack } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Note } from '@/types/notes';
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/contexts/ThemeContext';
import AttachMetaSummariesModal from './AttachMetaSummariesModal';

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
  onAttachMetaSummary?: () => void;
  attachedNotesCount: number;
  attachedNotes: Note[];
  onDetachNote: (noteId: string) => void;
  maxNotes: number;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  title,
  onAttachNotes,
  onAttachMetaSummary,
  attachedNotesCount,
  attachedNotes,
  onDetachNote,
  maxNotes
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [showAttachedNotes, setShowAttachedNotes] = useState(false);
  const [isAttachMetaSummaryModalOpen, setIsAttachMetaSummaryModalOpen] = useState(false);
  
  return (
    <div className={`sticky top-0 z-10 border-b ${isDarkMode ? 'bg-[#1D2433] border-gray-700' : 'bg-white border-gray-200'} py-3 px-4`}>
      <div className="flex justify-between items-center">
        <h1 className={`text-lg font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
          {title}
        </h1>
        
        <div className="flex items-center gap-2">
          {/* Attached notes count */}
          {attachedNotesCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm"
              className={`flex items-center ${isDarkMode ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}
              onClick={() => setShowAttachedNotes(!showAttachedNotes)}
            >
              <Badge variant="outline" className="mr-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 border-indigo-100 dark:border-indigo-800">
                {attachedNotesCount}
              </Badge>
              <span className="mr-1">Attached</span>
              {showAttachedNotes ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          )}
          
          {/* Attach buttons */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className={`${isDarkMode ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : ''}`}>
                <Paperclip className="h-4 w-4 mr-1" />
                Attach
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={isDarkMode ? 'bg-gray-800 text-gray-200 border-gray-700' : ''}>
              <DropdownMenuItem 
                onClick={onAttachNotes}
                disabled={attachedNotesCount >= maxNotes}
                className={isDarkMode ? 'hover:bg-gray-700 focus:bg-gray-700' : ''}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Attach Notes {attachedNotesCount >= maxNotes && `(${maxNotes} max)`}
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setIsAttachMetaSummaryModalOpen(true)}
                className={isDarkMode ? 'hover:bg-gray-700 focus:bg-gray-700' : ''}
              >
                <FileStack className="h-4 w-4 mr-2" />
                Attach Meta-Summary
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Attached notes list (collapsible) */}
      {showAttachedNotes && attachedNotes.length > 0 && (
        <div className={`mt-2 p-2 rounded-md text-sm ${isDarkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
          <div className={`font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Attached Notes:</div>
          <ul className="space-y-1">
            {attachedNotes.map(note => (
              <li key={note.id} className="flex justify-between items-center">
                <span className={`truncate ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>• {note.title}</span>
                <Button
                  variant="ghost" 
                  size="icon" 
                  className={`h-6 w-6 ${isDarkMode ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'}`}
                  onClick={() => onDetachNote(note.id)}
                >
                  <Trash2 className="h-3 w-3" />
                  <span className="sr-only">Remove</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      
      {/* Meta-Summary Modal */}
      <AttachMetaSummariesModal
        isOpen={isAttachMetaSummaryModalOpen}
        onClose={() => setIsAttachMetaSummaryModalOpen(false)}
        onAttach={(metaSummaryId) => {
          // Handle attaching the meta-summary - this will need to be implemented
          console.log('Attaching meta-summary:', metaSummaryId);
          setIsAttachMetaSummaryModalOpen(false);
        }}
      />
    </div>
  );
};

export default ChatHeader;
