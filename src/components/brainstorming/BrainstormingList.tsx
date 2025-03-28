
import React, { useState } from 'react';
import { MessageSquare, MoreVertical, Edit, Archive, Trash2 } from 'lucide-react';
import { BrainstormingChat } from '@/services/brainstormingService';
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
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface BrainstormingListProps {
  chats: BrainstormingChat[];
  isLoading: boolean;
  onSelect: (chat: BrainstormingChat) => void;
  onDelete: (id: string) => void;
  onRename?: (id: string, newTitle: string) => void;
  onArchive?: (id: string) => void;
  selectedChatId?: string | null;
}

export const BrainstormingList: React.FC<BrainstormingListProps> = ({
  chats,
  isLoading,
  onSelect,
  onDelete,
  onRename,
  onArchive,
  selectedChatId
}) => {
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);

  const handleRename = (id: string, title: string) => {
    setChatToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRename = () => {
    if (chatToRename && onRename && newTitle.trim()) {
      onRename(chatToRename.id, newTitle.trim());
      setChatToRename(null);
    }
  };

  const confirmDelete = () => {
    if (chatToDelete) {
      onDelete(chatToDelete);
      setChatToDelete(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (chats.length === 0) {
    return (
      <div className="text-center py-8 px-4 text-gray-500">
        No chats yet. Create your first chat!
      </div>
    );
  }

  return (
    <div className="space-y-1 px-2">
      {chats.map((chat) => (
        <div
          key={chat.id}
          className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer ${
            selectedChatId === chat.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'
          }`}
        >
          <div 
            className="flex items-center gap-2 flex-1 min-w-0"
            onClick={() => onSelect(chat)}
          >
            <MessageSquare className="h-4 w-4 shrink-0" />
            <div className="truncate">{chat.title}</div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">More options</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRename(chat.id, chat.title);
                }}
              >
                <Edit className="mr-2 h-4 w-4" />
                <span>Rename</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onArchive) onArchive(chat.id);
                }}
              >
                <Archive className="mr-2 h-4 w-4" />
                <span>Archive</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600"
                onClick={(e) => {
                  e.stopPropagation();
                  setChatToDelete(chat.id);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ))}
      
      {/* Rename Dialog */}
      <Dialog open={chatToRename !== null} onOpenChange={(open) => !open && setChatToRename(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename Chat</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Input 
              value={newTitle} 
              onChange={(e) => setNewTitle(e.target.value)} 
              placeholder="Enter new title"
              className="w-full"
              autoFocus
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmRename} disabled={!newTitle.trim()}>Rename</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation */}
      <AlertDialog open={chatToDelete !== null} onOpenChange={(open) => !open && setChatToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the chat and all its messages.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
