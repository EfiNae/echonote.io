
// Update to add meta-summaries support
import React, { useState } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Paperclip, XCircle, Layers, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Note } from '@/types/notes';
import { MetaSummary } from '@/services/metaSummaryService';
import { useTheme } from '@/contexts/ThemeContext';
import { AttachMetaSummaryModal } from './AttachMetaSummaryModal';

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
  onAttachMetaSummaries?: () => void;
  attachedNotesCount: number;
  attachedMetaSummariesCount?: number;
  attachedNotes: Note[];
  attachedMetaSummaries?: MetaSummary[];
  onDetachNote: (noteId: string) => void;
  onDetachMetaSummary?: (metaSummaryId: string) => void;
  maxNotes: number;
  maxMetaSummaries?: number;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  title,
  onAttachNotes,
  onAttachMetaSummaries,
  attachedNotesCount,
  attachedMetaSummariesCount = 0,
  attachedNotes,
  attachedMetaSummaries = [],
  onDetachNote,
  onDetachMetaSummary,
  maxNotes,
  maxMetaSummaries = 3,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [isMetaSummaryModalOpen, setIsMetaSummaryModalOpen] = useState(false);
  
  const totalAttached = attachedNotesCount + attachedMetaSummariesCount;
  
  return (
    <div className={`p-4 border-b ${isDarkMode ? 'bg-[#1D2432] border-gray-800' : 'bg-white border-gray-200'} flex flex-col gap-2`}>
      <div className="flex justify-between items-center">
        <h2 className={`font-semibold text-lg ${isDarkMode ? 'text-gray-100' : ''}`}>{title}</h2>
        
        <div className="flex gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={onAttachNotes}
                  className={`${isDarkMode ? 'hover:bg-gray-800 text-gray-300 border-gray-700' : ''} flex items-center`}
                >
                  <Paperclip className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Notes</span>
                  {attachedNotesCount > 0 && (
                    <Badge 
                      variant={isDarkMode ? "outline" : "secondary"} 
                      className={`ml-1 ${isDarkMode ? 'bg-gray-800 text-gray-300 border-gray-700' : ''}`}
                    >
                      {attachedNotesCount}
                    </Badge>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Attach notes to this chat</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsMetaSummaryModalOpen(true)}
                  className={`${isDarkMode ? 'hover:bg-gray-800 text-gray-300 border-gray-700' : ''} flex items-center`}
                >
                  <Layers className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Meta</span>
                  {attachedMetaSummariesCount > 0 && (
                    <Badge 
                      variant={isDarkMode ? "outline" : "secondary"} 
                      className={`ml-1 ${isDarkMode ? 'bg-gray-800 text-gray-300 border-gray-700' : ''}`}
                    >
                      {attachedMetaSummariesCount}
                    </Badge>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Attach meta-summaries to this chat</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
      
      {totalAttached > 0 && (
        <div className={`flex flex-wrap gap-2 overflow-x-auto pb-2 ${isDarkMode ? 'scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600' : 'scrollbar-thin scrollbar-track-gray-200 scrollbar-thumb-gray-400'}`}>
          {attachedNotes.map(note => (
            <Badge 
              key={note.id} 
              variant={isDarkMode ? "outline" : "secondary"}
              className={`flex items-center py-1 px-2 max-w-[200px] ${isDarkMode ? 'bg-gray-800 text-gray-300 border-gray-700' : ''}`}
            >
              <span className="truncate">{note.title}</span>
              <button 
                onClick={() => onDetachNote(note.id)} 
                className={`ml-1 rounded-full p-0.5 ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          
          {attachedMetaSummaries.map(ms => (
            <Badge 
              key={ms.id} 
              variant={isDarkMode ? "outline" : "secondary"}
              className={`flex items-center py-1 px-2 max-w-[200px] ${
                isDarkMode 
                  ? 'bg-indigo-900 text-indigo-200 border-indigo-800' 
                  : 'bg-indigo-100 text-indigo-800 border-indigo-200'
              }`}
            >
              <Layers className="h-3 w-3 mr-1 flex-shrink-0" />
              <span className="truncate">{ms.title}</span>
              <button 
                onClick={() => onDetachMetaSummary && onDetachMetaSummary(ms.id)} 
                className={`ml-1 rounded-full p-0.5 ${
                  isDarkMode 
                    ? 'hover:bg-indigo-800' 
                    : 'hover:bg-indigo-200'
                }`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      
      <AttachMetaSummaryModal
        isOpen={isMetaSummaryModalOpen}
        onClose={() => setIsMetaSummaryModalOpen(false)}
        onAttach={(metaSummaryIds) => {
          if (onAttachMetaSummaries) {
            // Call a function in parent component that will handle the attachment
            // This is just a placeholder, we'll implement the actual function later
            // For now we just close the modal
            setIsMetaSummaryModalOpen(false);
          }
        }}
        existingMetaSummaryIds={attachedMetaSummaries.map(ms => ms.id)}
        maxMetaSummaries={maxMetaSummaries}
      />
    </div>
  );
};

export default ChatHeader;
