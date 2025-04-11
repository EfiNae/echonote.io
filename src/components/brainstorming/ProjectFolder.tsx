
import React from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronRight, MoreVertical, FolderOpen, Folder } from 'lucide-react';
import { BrainstormingProject } from '@/services/projectService';
import { BrainstormingChat } from '@/services/brainstormingService';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/contexts/ThemeContext';

interface ProjectFolderProps {
  project: BrainstormingProject;
  chats: BrainstormingChat[];
  isExpanded: boolean;
  selectedChatId: string | null;
  onExpandToggle: (e: React.MouseEvent) => void;
  onSelectChat: (chat: BrainstormingChat) => void;
  onRenameProject: () => void;
  onDeleteProject: () => void;
  onRenameChat: (chatId: string, title: string) => void;
  onDeleteChat: (chatId: string) => void;
  onMoveChat: (chatId: string, projectId: string | null) => void;
  projects: BrainstormingProject[];
}

const ProjectFolder: React.FC<ProjectFolderProps> = ({
  project,
  chats,
  isExpanded,
  selectedChatId,
  onExpandToggle,
  onSelectChat,
  onRenameProject,
  onDeleteProject,
  onRenameChat,
  onDeleteChat,
  onMoveChat,
  projects
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  const folderVariants = {
    collapsed: { 
      height: 0,
      opacity: 0,
      transition: { 
        duration: 0.3,
        ease: "easeInOut"
      }
    },
    expanded: { 
      height: "auto",
      opacity: 1,
      transition: { 
        duration: 0.3,
        ease: "easeInOut",
        staggerChildren: 0.1,
        delayChildren: 0.1
      }
    }
  };

  const chatItemVariants = {
    collapsed: { opacity: 0, y: -10 },
    expanded: { opacity: 1, y: 0 }
  };

  return (
    <div>
      <div
        className={`project-folder group ${
          isDarkMode ? 'hover:bg-gray-700 text-gray-200' : 'hover:bg-gray-100 text-gray-700'
        } flex items-center justify-between`}
      >
        <div 
          className="flex items-center cursor-pointer flex-1"
          onClick={onExpandToggle}
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-gray-500 mr-1 flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-gray-500 mr-1 flex-shrink-0" />
          )}
          
          {isExpanded ? (
            <FolderOpen className="h-4 w-4 text-indigo-500 mr-2 flex-shrink-0" />
          ) : (
            <Folder className="h-4 w-4 text-indigo-500 mr-2 flex-shrink-0" />
          )}
          
          <span className="truncate text-sm">{project.title}</span>
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger className="opacity-0 group-hover:opacity-100 transition-opacity">
            <MoreVertical className="h-4 w-4 text-gray-500" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onRenameProject}>
              Rename
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-red-600"
              onClick={onDeleteProject}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <motion.div
        variants={folderVariants}
        initial="collapsed"
        animate={isExpanded ? "expanded" : "collapsed"}
        className="overflow-hidden"
      >
        <div className="pl-9 pt-1 pb-1 space-y-1">
          {chats.length > 0 ? (
            chats.map(chat => (
              <motion.div
                key={chat.id}
                variants={chatItemVariants}
                className={`chat-list-item group ${
                  selectedChatId === chat.id 
                    ? isDarkMode 
                      ? 'bg-indigo-900/40 text-indigo-300' 
                      : 'bg-indigo-50 text-indigo-700' 
                    : isDarkMode
                      ? 'hover:bg-gray-700/70 text-gray-300'
                      : 'hover:bg-gray-100 text-gray-700'
                }`}
                onClick={() => onSelectChat(chat)}
              >
                <span className="truncate text-sm flex-1">{chat.title}</span>
                
                <DropdownMenu>
                  <DropdownMenuTrigger className="opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <MoreVertical className="h-3.5 w-3.5 text-gray-500" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={e => {
                      e.stopPropagation();
                      onRenameChat(chat.id, chat.title);
                    }}>
                      Rename
                    </DropdownMenuItem>
                    
                    <DropdownMenuItem onClick={e => {
                      e.stopPropagation();
                      onMoveChat(chat.id, null); // Move to no project (root)
                    }}>
                      Move to Root
                    </DropdownMenuItem>
                    
                    {projects.filter(p => p.id !== project.id).length > 0 && (
                      <>
                        <DropdownMenuSeparator />
                        {projects
                          .filter(p => p.id !== project.id)
                          .map(p => (
                            <DropdownMenuItem 
                              key={p.id}
                              onClick={e => {
                                e.stopPropagation();
                                onMoveChat(chat.id, p.id);
                              }}
                            >
                              Move to {p.title}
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
            ))
          ) : (
            <div className="text-xs text-gray-500 italic py-1">
              No chats in this project
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ProjectFolder;
