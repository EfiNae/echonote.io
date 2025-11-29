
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
  MessageSquare,
  Code,
  BarChart3,
  Kanban,
  Users,
  Scale,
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
import { PersonaType, getPersona } from '@/types/personas';
import WebSearchToggle from '@/components/brainstorming/WebSearchToggle';

interface ChatHeaderProps {
  chatId: string;
  onAttachNotes: () => void;
  onAttachMetaSummaries: () => void;
  attachedNotes: Note[];
  attachedMetaSummaries: MetaSummary[];
  onDetachNote: (noteId: string) => void;
  onDetachMetaSummary: (metaSummaryId: string) => void;
  selectedPersona?: PersonaType;
}

// Map persona IDs to Lucide icons
const personaIcons: Record<PersonaType, React.ReactNode> = {
  general: <MessageSquare className="h-3.5 w-3.5" />,
  developer: <Code className="h-3.5 w-3.5" />,
  analyst: <BarChart3 className="h-3.5 w-3.5" />,
  product_manager: <Kanban className="h-3.5 w-3.5" />,
  tech_lead: <Users className="h-3.5 w-3.5" />,
  decision_maker: <Scale className="h-3.5 w-3.5" />,
};

const ChatHeader: React.FC<ChatHeaderProps> = ({
  chatId,
  onAttachNotes,
  onAttachMetaSummaries,
  attachedNotes,
  attachedMetaSummaries,
  onDetachNote,
  onDetachMetaSummary,
  selectedPersona = 'general',
}) => {
  console.log(`[ChatHeader] Rendering with selectedPersona: ${selectedPersona}`);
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
  const currentPersona = getPersona(selectedPersona);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]); // Only depend on chatId - getBrainstormingChat accessed from closure

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="px-6 py-4 border-b border-border/60 bg-background/95 backdrop-blur-sm sticky top-0 z-10 shadow-sm"
    >
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.history.back()}
              className="mr-2 hover:bg-muted/50 transition-colors duration-fast"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <h2 className="text-xl font-display font-semibold tracking-tight truncate max-w-[200px] sm:max-w-xs text-foreground">
            {title || 'Brainstorming'}
          </h2>

          {/* Persona Indicator Badge - Always show current persona */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={`relative group/persona transition-all duration-normal ${
                  selectedPersona === 'general' ? 'opacity-60 hover:opacity-100' : ''
                }`}>
                  {/* Gradient glow on hover */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary/25 via-primary/30 to-primary/25 rounded-lg opacity-0 group-hover/persona:opacity-100 blur-sm transition-all duration-normal" />

                  {/* Badge */}
                  <div className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 border border-primary/30 shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-fast">
                    <div className="text-primary">
                      {personaIcons[selectedPersona] || personaIcons.general}
                    </div>
                    <span className="text-xs font-ui font-semibold text-primary">
                      {currentPersona.name}
                    </span>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs font-ui">AI Persona: {currentPersona.description}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="flex items-center space-x-2">
          {/* Web Search Toggle */}
          <WebSearchToggle chatId={chatId} />

          {totalAttached > 0 && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 font-ui transition-all duration-fast hover:border-primary/40 hover:shadow-sm"
                    onClick={() => setShowAttachmentsInfo(!showAttachmentsInfo)}
                  >
                    <PaperclipIcon className="h-4 w-4" />
                    <span className="font-medium">{totalAttached}</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-ui text-xs">View attached references</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-muted/50 transition-colors duration-fast"
              >
                <PaperclipIcon className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="font-ui">
              <DropdownMenuLabel className="font-semibold">Attach Content</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onAttachNotes}
                disabled={attachedNotesCount >= maxNotes}
                className="flex items-center transition-colors duration-fast"
              >
                <FileText className="mr-2 h-4 w-4" />
                <span>Attach Notes</span>
                {attachedNotesCount > 0 && (
                  <Badge variant="secondary" className="ml-2 font-ui font-medium">{attachedNotesCount}/{maxNotes}</Badge>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={onAttachMetaSummaries}
                disabled={attachedMetaSummariesCount >= maxMetaSummaries}
                className="flex items-center transition-colors duration-fast"
              >
                <BookOpen className="mr-2 h-4 w-4" />
                <span>Attach Meta-Summaries</span>
                {attachedMetaSummariesCount > 0 && (
                  <Badge variant="secondary" className="ml-2 font-ui font-medium">{attachedMetaSummariesCount}/{maxMetaSummaries}</Badge>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Attachments info panel */}
      {showAttachmentsInfo && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="absolute right-4 top-16 mt-1 w-72 p-4 rounded-xl bg-card/95 backdrop-blur-sm border border-border/60 shadow-lg z-50"
        >
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-ui font-semibold text-foreground">Attached Content</h3>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 hover:bg-muted/50 transition-colors duration-fast"
              onClick={() => setShowAttachmentsInfo(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {attachedNotes.length > 0 && (
            <div className="mb-3">
              <h4 className="text-sm font-ui font-medium mb-2 text-muted-foreground">Notes</h4>
              <div className="flex flex-wrap gap-1.5">
                {attachedNotes.map((note) => (
                  <Badge
                    key={note.id}
                    variant="secondary"
                    className="flex items-center gap-1.5 py-1.5 px-2.5 font-ui"
                  >
                    <span className="truncate max-w-[120px]">{note.title}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-4 w-4 p-0 ml-1 hover:bg-destructive/20 hover:text-destructive transition-colors duration-fast"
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
              <h4 className="text-sm font-ui font-medium mb-2 text-muted-foreground">Meta Summaries</h4>
              <div className="flex flex-wrap gap-1.5">
                {attachedMetaSummaries.map((ms) => (
                  <Badge
                    key={ms.id}
                    variant="secondary"
                    className="flex items-center gap-1.5 py-1.5 px-2.5 font-ui"
                  >
                    <span className="truncate max-w-[120px]">{ms.title}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-4 w-4 p-0 ml-1 hover:bg-destructive/20 hover:text-destructive transition-colors duration-fast"
                      onClick={() => onDetachMetaSummary(ms.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
};

export default React.memo(ChatHeader);
