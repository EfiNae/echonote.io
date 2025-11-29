
import React from 'react';
import { motion } from 'framer-motion';
import { MoreVertical, MessageSquare } from 'lucide-react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/contexts/ThemeContext';

interface ChatGroupsProps {
  today: BrainstormingChat[];
  yesterday: BrainstormingChat[];
  previousDays: BrainstormingChat[];
  selectedChatId: string | null;
  onSelectChat: (chat: BrainstormingChat) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onMoveChat: (chatId: string, projectId: string | null) => void;
  projects: BrainstormingProject[];
}

const ChatGroups: React.FC<ChatGroupsProps> = ({
  today,
  yesterday,
  previousDays,
  selectedChatId,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onMoveChat,
  projects
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { 
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 }
  };

  const renderChatItem = (chat: BrainstormingChat) => (
    <motion.div
      key={chat.id}
      variants={itemVariants}
      className={`group relative flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${
        selectedChatId === chat.id
          ? 'bg-muted text-foreground font-medium'
          : 'hover:bg-muted/50 text-foreground'
      }`}
      onClick={() => onSelectChat(chat)}
    >
      <div className="flex items-center flex-1 min-w-0 gap-2">
        <MessageSquare className={`h-3.5 w-3.5 flex-shrink-0 ${
          selectedChatId === chat.id
            ? 'text-foreground'
            : 'text-muted-foreground'
        }`} strokeWidth={1.5} />
        <span className="truncate text-sm">{chat.title}</span>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:bg-background/50 rounded"
          onClick={e => e.stopPropagation()}
        >
          <MoreVertical className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={e => {
            e.stopPropagation();
            onRenameChat(chat.id, chat.title);
          }}>
            Rename
          </DropdownMenuItem>

          {projects.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="font-medium text-xs px-2 py-1 rounded"
                disabled
              >
                MOVE TO PROJECT
              </DropdownMenuItem>
              {projects.map(project => (
                <DropdownMenuItem
                  key={project.id}
                  onClick={e => {
                    e.stopPropagation();
                    onMoveChat(chat.id, project.id);
                  }}
                >
                  {project.title}
                </DropdownMenuItem>
              ))}
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-600"
            onClick={e => {
              e.stopPropagation();
              onDeleteChat(chat.id);
            }}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-0.5"
    >
      {today.length > 0 && (
        <div className="space-y-0.5">
          {today.map(renderChatItem)}
        </div>
      )}

      {yesterday.length > 0 && (
        <div className="space-y-0.5 mt-3">
          <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
            Yesterday
          </div>
          {yesterday.map(renderChatItem)}
        </div>
      )}

      {previousDays.length > 0 && (
        <div className="space-y-0.5 mt-3">
          <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
            Previous 7 days
          </div>
          {previousDays.map(renderChatItem)}
        </div>
      )}

      {today.length === 0 && yesterday.length === 0 && previousDays.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">No chats found</p>
          <p className="text-xs mt-1">Create a new chat to get started</p>
        </div>
      )}
    </motion.div>
  );
};

// Helper functions for date operations are kept in component file
function isToday(date: Date) {
  const today = new Date();
  return date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();
}

function isYesterday(date: Date) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
}

export default ChatGroups;
