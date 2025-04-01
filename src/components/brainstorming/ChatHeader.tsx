
import React from 'react';
import { Button } from "@/components/ui/button";
import { PlusCircle, X, FileText } from "lucide-react";
import { Note } from '@/types/notes';
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useTheme } from "@/contexts/ThemeContext";

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
  attachedNotesCount: number;
  maxNotes: number;
  attachedNotes?: Note[];
  onDetachNote?: (noteId: string) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  title,
  onAttachNotes,
  attachedNotesCount,
  maxNotes,
  attachedNotes = [],
  onDetachNote
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  return (
    <div className={`px-4 py-3 border-b flex flex-col gap-2 ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between">
        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{title}</h2>
        <div>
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
      {attachedNotes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachedNotes.map(note => (
            <TooltipProvider key={note.id}>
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
