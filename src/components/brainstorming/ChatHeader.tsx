
import React from 'react';
import { Button } from "@/components/ui/button";
import { PlusCircle, X, FileText, Layers } from "lucide-react";
import { Note } from '@/types/notes';
import { MetaSummary } from '@/types/meta-summary';
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useTheme } from "@/contexts/ThemeContext";

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
  onAttachMetaSummaries?: () => void;
  attachedNotesCount: number;
  attachedMetaSummariesCount?: number;
  maxNotes: number;
  maxMetaSummaries?: number;
  attachedNotes?: Note[];
  attachedMetaSummaries?: MetaSummary[];
  onDetachNote?: (noteId: string) => void;
  onDetachMetaSummary?: (metaSummaryId: string) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  title,
  onAttachNotes,
  onAttachMetaSummaries,
  attachedNotesCount,
  attachedMetaSummariesCount = 0,
  maxNotes,
  maxMetaSummaries = 3,
  attachedNotes = [],
  attachedMetaSummaries = [],
  onDetachNote,
  onDetachMetaSummary
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  return (
    <div className={`px-4 py-3 border-b flex flex-col gap-2 ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between">
        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{title}</h2>
        <div className="flex gap-2">
          {onAttachMetaSummaries && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex items-center gap-1"
              onClick={onAttachMetaSummaries}
              disabled={attachedMetaSummariesCount >= (maxMetaSummaries || 3)}
            >
              <Layers className="h-4 w-4" />
              <span>Meta-Summaries</span>
              {attachedMetaSummariesCount > 0 && (
                <span className={`ml-1 px-1.5 py-0.5 text-xs rounded-full 
                  ${isDarkMode ? 'bg-gray-800 text-gray-200' : 'bg-gray-200 text-gray-800'}`}>
                  {attachedMetaSummariesCount}
                </span>
              )}
            </Button>
          )}
          
          <Button 
            variant="outline" 
            size="sm" 
            className="flex items-center gap-1"
            onClick={onAttachNotes}
            disabled={attachedNotesCount >= maxNotes}
          >
            <PlusCircle className="h-4 w-4" />
            <span>Attach Notes</span>
            {attachedNotesCount > 0 && (
              <span className={`ml-1 px-1.5 py-0.5 text-xs rounded-full 
                ${isDarkMode ? 'bg-gray-800 text-gray-200' : 'bg-gray-200 text-gray-800'}`}>
                {attachedNotesCount}
              </span>
            )}
          </Button>
        </div>
      </div>
      
      {/* Display attached notes */}
      {(attachedNotes.length > 0 || attachedMetaSummaries.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {attachedMetaSummaries.map(metaSummary => (
            <TooltipProvider key={`meta-${metaSummary.id}`}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant="outline" className={`flex items-center gap-1.5 py-1 px-2 ${isDarkMode ? 'bg-indigo-900/60 hover:bg-indigo-800/80 border-indigo-700' : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200'}`}>
                    <Layers className="h-3 w-3 text-indigo-500" />
                    <span className="truncate max-w-[150px]">{metaSummary.title}</span>
                    {onDetachMetaSummary && (
                      <X 
                        className="h-3 w-3 cursor-pointer hover:text-red-500" 
                        onClick={() => onDetachMetaSummary(metaSummary.id)}
                      />
                    )}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{metaSummary.title}</p>
                  <p className="text-xs text-muted-foreground">Click × to detach</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))}
          
          {attachedNotes.map(note => (
            <TooltipProvider key={`note-${note.id}`}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant="outline" className={`flex items-center gap-1.5 py-1 px-2 ${isDarkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
                    <FileText className="h-3 w-3" />
                    <span className="truncate max-w-[150px]">{note.title}</span>
                    {onDetachNote && (
                      <X 
                        className="h-3 w-3 cursor-pointer hover:text-red-500" 
                        onClick={() => onDetachNote(note.id)}
                      />
                    )}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{note.title}</p>
                  <p className="text-xs text-muted-foreground">Click × to detach</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatHeader;
