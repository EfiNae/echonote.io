
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Paperclip, FilePlus, Info, X, ChevronLeft } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Badge } from "@/components/ui/badge";
import { Note } from '@/types/notes';
import { MetaSummary } from '@/services/metaSummaryService';
import { useNavigate } from 'react-router-dom';

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
  onAttachMetaSummaries: () => void;
  attachedNotesCount: number;
  attachedMetaSummariesCount: number;
  attachedNotes: Note[];
  attachedMetaSummaries: MetaSummary[];
  onDetachNote: (noteId: string) => void;
  onDetachMetaSummary: (metaSummaryId: string) => void;
  maxNotes: number;
  maxMetaSummaries: number;
  isMobile?: boolean;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ 
  title, 
  onAttachNotes, 
  onAttachMetaSummaries,
  attachedNotesCount,
  attachedMetaSummariesCount,
  attachedNotes,
  attachedMetaSummaries,
  onDetachNote,
  onDetachMetaSummary,
  maxNotes,
  maxMetaSummaries,
  isMobile = false
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [showAttachmentsInfo, setShowAttachmentsInfo] = useState(false);
  const navigate = useNavigate();

  const handleBackClick = () => {
    navigate('/brainstorming');
  };

  return (
    <div className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} p-3 flex items-center justify-between bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm z-10`}>
      <div className="flex items-center">
        {isMobile && (
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleBackClick}
            className="mr-2"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        )}
        <h2 className={`font-medium ${isMobile ? 'text-lg' : 'text-xl'} ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
          {title}
        </h2>
      </div>
      
      <div className="flex items-center gap-2">
        {attachedNotesCount > 0 || attachedMetaSummariesCount > 0 ? (
          <div className="relative">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="flex items-center gap-1 text-sm"
                    onClick={() => setShowAttachmentsInfo(!showAttachmentsInfo)}
                  >
                    <Paperclip className="h-4 w-4" />
                    <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>
                      {attachedNotesCount + attachedMetaSummariesCount} attached
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>View attached content</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            
            {showAttachmentsInfo && (
              <div className={`absolute right-0 top-full mt-1 w-72 p-3 rounded-md shadow-lg z-50 ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
                <div className="flex justify-between items-center mb-2">
                  <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Attached Content</h3>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6"
                    onClick={() => setShowAttachmentsInfo(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                
                {attachedNotes.length > 0 && (
                  <div className="mb-3">
                    <h4 className={`text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Notes</h4>
                    <div className="flex flex-wrap gap-1">
                      {attachedNotes.map((note) => (
                        <Badge 
                          key={note.id} 
                          variant="secondary"
                          className="flex items-center gap-1 py-1 px-2"
                        >
                          <span className="truncate max-w-[120px]">{note.title}</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-4 w-4 p-0 ml-1" 
                            onClick={() => onDetachNote(note.id)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {attachedMetaSummaries.length > 0 && (
                  <div>
                    <h4 className={`text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Meta Summaries</h4>
                    <div className="flex flex-wrap gap-1">
                      {attachedMetaSummaries.map((ms) => (
                        <Badge 
                          key={ms.id} 
                          variant="secondary"
                          className="flex items-center gap-1 py-1 px-2"
                        >
                          <span className="truncate max-w-[120px]">{ms.title}</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-4 w-4 p-0 ml-1" 
                            onClick={() => onDetachMetaSummary(ms.id)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}

        {!isMobile && (
          <>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost"
                    size="icon"
                    disabled={attachedNotesCount >= maxNotes}
                    onClick={onAttachNotes}
                  >
                    <Paperclip className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Attach notes to this chat</p>
                  {attachedNotesCount >= maxNotes && <p>Maximum {maxNotes} notes</p>}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost"
                    size="icon"
                    disabled={attachedMetaSummariesCount >= maxMetaSummaries}
                    onClick={onAttachMetaSummaries}
                  >
                    <FilePlus className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Attach meta-summaries to this chat</p>
                  {attachedMetaSummariesCount >= maxMetaSummaries && <p>Maximum {maxMetaSummaries} meta-summaries</p>}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </>
        )}
        
        {isMobile && (
          <Button 
            variant="ghost"
            size="icon"
            onClick={() => {
              if (attachedNotesCount < maxNotes) {
                onAttachNotes();
              } else if (attachedMetaSummariesCount < maxMetaSummaries) {
                onAttachMetaSummaries();
              }
            }}
            disabled={attachedNotesCount >= maxNotes && attachedMetaSummariesCount >= maxMetaSummaries}
          >
            <Paperclip className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default ChatHeader;
