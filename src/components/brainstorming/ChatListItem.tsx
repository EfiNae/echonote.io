
import React, { useState } from 'react';
import { MessageSquare, MoreVertical, Edit, Trash2, Folder } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";

interface ChatListItemProps {
  chat: BrainstormingChat;
  isSelected: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDelete: () => void;
  onMove: (projectId: string | null) => void;
  projects: BrainstormingProject[];
}

const ChatListItem: React.FC<ChatListItemProps> = ({ 
  chat, 
  isSelected, 
  onSelect,
  onRename,
  onDelete,
  onMove,
  projects
}) => {
  const [showMoveMenu, setShowMoveMenu] = useState(false);

  return (
    <div 
      className={`chat-list-item group ${isSelected ? 'bg-primary/10 text-primary' : ''}`}
      onClick={onSelect}
    >
      <MessageSquare className="h-4 w-4 mr-2 flex-shrink-0 text-gray-500" />
      <span className="truncate flex-1">{chat.title}</span>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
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
              onRename();
            }}
          >
            <Edit className="mr-2 h-4 w-4" />
            <span>Rename</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setShowMoveMenu(true);
            }}
          >
            <Folder className="mr-2 h-4 w-4" />
            <span>Move to project</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer text-red-600"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Move to project dialog */}
      <Dialog open={showMoveMenu} onOpenChange={setShowMoveMenu}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Move to project</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-4 max-h-[300px] overflow-y-auto">
            <Button 
              variant="outline" 
              className="justify-start text-left"
              onClick={() => {
                onMove(null);
                setShowMoveMenu(false);
              }}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Main list (no project)
            </Button>
            {projects.map(project => (
              <Button 
                key={project.id}
                variant="outline" 
                className="justify-start text-left"
                onClick={() => {
                  onMove(project.id);
                  setShowMoveMenu(false);
                }}
                disabled={chat.project_id === project.id}
              >
                <Folder className="h-4 w-4 mr-2" />
                {project.title}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ChatListItem;
