
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { 
  PaperclipIcon, 
  FileText, 
  ChevronDown, 
  X, 
  Menu, 
  BookOpen,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Note } from '@/types/notes';
import { MetaSummary } from '@/services/metaSummaryService';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from '@/hooks/use-mobile';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

interface ChatHeaderProps {
  chatId: string;
  onAttachNotes: () => void;
  onAttachMetaSummaries: () => void;
  attachedNotes: Note[];
  attachedMetaSummaries: MetaSummary[];
  onDetachNote: (noteId: string) => void;
  onDetachMetaSummary: (metaSummaryId: string) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ 
  chatId,
  onAttachNotes,
  onAttachMetaSummaries,
  attachedNotes,
  attachedMetaSummaries,
  onDetachNote,
  onDetachMetaSummary,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  const { chats, getBrainstormingChat } = useBrainstormingChats();
  const [title, setTitle] = useState<string>('');
  const [showAttachmentsInfo, setShowAttachmentsInfo] = useState(false);
  
  // Derived values
  const maxNotes = 10;
  const maxMetaSummaries = 3;
  const attachedNotesCount = attachedNotes?.length || 0;
  const attachedMetaSummariesCount = attachedMetaSummaries?.length || 0;
  const totalAttached = attachedNotesCount + attachedMetaSummariesCount;

  useEffect(() => {
    const loadChatTitle = () => {
      if (chatId) {
        const chat = getBrainstormingChat(chatId);
        if (chat) {
          setTitle(chat.title);
        }
      }
    };
    
    loadChatTitle();
  }, [chatId, getBrainstormingChat, chats]);

  return (
    <motion.div 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={`px-4 py-3 border-b ${
        isDarkMode ? 'bg-[#0f172a] border-gray-800' : 'bg-white border-gray-200'
      } sticky top-0 z-10`}
    >
      <div className="flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.history.back()}
              className="mr-2"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <h2 className={`text-lg font-medium truncate max-w-[200px] sm:max-w-xs ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
            {title || 'Brainstorming'}
          </h2>
        </div>
        
        <div className="flex items-center space-x-2">
          {totalAttached > 0 && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setShowAttachmentsInfo(!showAttachmentsInfo)}
                  >
                    <PaperclipIcon className="h-4 w-4" />
                    <span>{totalAttached}</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>View attached references</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon"
              >
                <PaperclipIcon className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Attach Content</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={onAttachNotes}
                disabled={attachedNotesCount >= maxNotes}
                className="flex items-center"
              >
                <FileText className="mr-2 h-4 w-4" />
                <span>Attach Notes</span>
                {attachedNotesCount > 0 && (
                  <Badge variant="secondary" className="ml-2">{attachedNotesCount}/{maxNotes}</Badge>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={onAttachMetaSummaries}
                disabled={attachedMetaSummariesCount >= maxMetaSummaries}
                className="flex items-center"
              >
                <BookOpen className="mr-2 h-4 w-4" />
                <span>Attach Meta-Summaries</span>
                {attachedMetaSummariesCount > 0 && (
                  <Badge variant="secondary" className="ml-2">{attachedMetaSummariesCount}/{maxMetaSummaries}</Badge>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Attachments info panel */}
      {showAttachmentsInfo && (
        <div className={`absolute right-4 top-16 mt-1 w-72 p-3 rounded-md shadow-lg z-50 ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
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
    </motion.div>
  );
};

export default ChatHeader;
