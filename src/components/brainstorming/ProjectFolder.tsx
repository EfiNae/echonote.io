
import React from 'react';
import { ChevronDown, ChevronRight, MoreVertical, Edit, Trash2, Folder } from 'lucide-react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ChatListItem from './ChatListItem';

interface ProjectFolderProps {
  project: BrainstormingProject;
  chats: BrainstormingChat[];
  isExpanded: boolean;
  selectedChatId: string | null;
  onExpandToggle: (e: React.MouseEvent) => void;
  onSelectChat: (chat: BrainstormingChat) => void;
  onRenameProject: () => void;
  onDeleteProject: () => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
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
  return (
    <div className="mb-1">
      <div className="project-folder group">
        <button 
          className="flex items-center flex-grow focus:outline-none" 
          onClick={onExpandToggle}
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
          ) : (
            <ChevronRight className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
          )}
          <Folder className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
          <span className="truncate">{project.title}</span>
        </button>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity ml-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">More options</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onRenameProject();
              }}
            >
              <Edit className="mr-2 h-4 w-4" />
              <span>Rename project</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer text-red-600"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteProject();
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              <span>Delete project</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className={isExpanded ? 'folder-expanded' : 'folder-collapsed'}>
        <div className="project-folder-content">
          {chats.length > 0 ? (
            chats.map(chat => (
              <ChatListItem
                key={chat.id}
                chat={chat}
                isSelected={selectedChatId === chat.id}
                onSelect={() => onSelectChat(chat)}
                onRename={() => onRenameChat(chat.id, chat.title)}
                onDelete={() => onDeleteChat(chat.id)}
                onMove={(projectId) => onMoveChat(chat.id, projectId)}
                projects={projects}
              />
            ))
          ) : (
            <div className="text-gray-400 text-xs italic py-2 px-2">No chats in this project</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectFolder;
