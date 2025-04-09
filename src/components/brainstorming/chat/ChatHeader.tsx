
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { 
  PaperclipIcon, 
  ClipboardList, 
  ChevronDown, 
  X, 
  FileText, 
  BookOpen,
  Menu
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

interface ChatHeaderProps {
  chatId: string;
  onAttachNotes: () => void;
  onAttachMetaSummaries: () => void;
  attachedNotes: Note[];
  attachedMetaSummaries: MetaSummary[];
  onDetachNote: (noteId: string) => void;
  onDetachMetaSummary: (metaSummaryId: string) => void;
  maxNotes?: number;
  maxMetaSummaries?: number;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ 
  chatId,
  onAttachNotes,
  onAttachMetaSummaries,
  attachedNotes,
  attachedMetaSummaries,
  onDetachNote,
  onDetachMetaSummary,
  maxNotes = 10,
  maxMetaSummaries = 3,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  const { getBrainstormingChat } = useBrainstormingChats();
  const [title, setTitle] = useState<string>('');
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const loadChatTitle = async () => {
      if (chatId) {
        try {
          const chat = await getBrainstormingChat(chatId);
          if (chat) {
            setTitle(chat.title);
          }
        } catch (error) {
          console.error("Error loading chat title:", error);
        }
      }
    };
    
    loadChatTitle();
  }, [chatId, getBrainstormingChat]);

  const totalAttached = attachedNotes.length + attachedMetaSummaries.length;
  const canAttachMoreNotes = attachedNotes.length < maxNotes;
  const canAttachMoreMetaSummaries = attachedMetaSummaries.length < maxMetaSummaries;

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
          {!isMobile ? (
            <>
              {totalAttached > 0 && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setShowMenu(!showMenu)}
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
                  <DropdownMenuLabel>Add References</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={!canAttachMoreNotes}
                    onClick={onAttachNotes}
                    className="flex items-center gap-2"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Attach Notes ({attachedNotes.length}/{maxNotes})</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!canAttachMoreMetaSummaries}
                    onClick={onAttachMetaSummaries}
                    className="flex items-center gap-2"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>Attach Meta-Summaries ({attachedMetaSummaries.length}/{maxMetaSummaries})</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowMenu(!showMenu)}
            >
              {totalAttached > 0 ? (
                <div className="relative">
                  <PaperclipIcon className="h-5 w-5" />
                  <span className="absolute -top-2 -right-2 bg-indigo-600 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {totalAttached}
                  </span>
                </div>
              ) : (
                <PaperclipIcon className="h-5 w-5" />
              )}
            </Button>
          )}
        </div>
      </div>
      
      {/* Attached items panel */}
      {showMenu && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className={`mt-3 p-3 rounded-lg ${
            isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'
          } border max-w-4xl mx-auto`}
        >
          <div className="flex justify-between items-center mb-2">
            <h3 className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>
              Attached References
            </h3>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6" 
              onClick={() => setShowMenu(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="space-y-3">
            {attachedNotes.length > 0 && (
              <div>
                <h4 className={`text-xs font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-1`}>
                  Notes ({attachedNotes.length}/{maxNotes})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {attachedNotes.map(note => (
                    <div 
                      key={note.id} 
                      className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${
                        isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      <FileText className="h-3 w-3" />
                      <span className="truncate max-w-[100px] sm:max-w-[150px]">{note.title}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-4 w-4 rounded-full"
                        onClick={() => onDetachNote(note.id)}
                      >
                        <X className="h-2 w-2" />
                      </Button>
                    </div>
                  ))}
                  {canAttachMoreNotes && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-6 px-2"
                      onClick={onAttachNotes}
                    >
                      Add Note
                    </Button>
                  )}
                </div>
              </div>
            )}
            
            {attachedMetaSummaries.length > 0 && (
              <div>
                <h4 className={`text-xs font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-1`}>
                  Meta-Summaries ({attachedMetaSummaries.length}/{maxMetaSummaries})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {attachedMetaSummaries.map(ms => (
                    <div 
                      key={ms.id} 
                      className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${
                        isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      <BookOpen className="h-3 w-3" />
                      <span className="truncate max-w-[100px] sm:max-w-[150px]">{ms.title}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-4 w-4 rounded-full"
                        onClick={() => onDetachMetaSummary(ms.id)}
                      >
                        <X className="h-2 w-2" />
                      </Button>
                    </div>
                  ))}
                  {canAttachMoreMetaSummaries && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-6 px-2"
                      onClick={onAttachMetaSummaries}
                    >
                      Add Meta-Summary
                    </Button>
                  )}
                </div>
              </div>
            )}
            
            {totalAttached === 0 && (
              <div className="flex flex-col gap-2">
                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  No references attached to this chat yet.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={onAttachNotes}
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    Attach Notes
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={onAttachMetaSummaries}
                  >
                    <BookOpen className="h-3 w-3 mr-1" />
                    Attach Meta-Summaries
                  </Button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default ChatHeader;
