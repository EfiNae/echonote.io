
import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DialogsProps {
  projectToRename: { id: string; title: string } | null;
  setProjectToRename: (value: { id: string; title: string } | null) => void;
  newTitle: string;
  setNewTitle: (value: string) => void;
  confirmRenameProject: () => void;

  chatToRename: { id: string; title: string } | null;
  setChatToRename: (value: { id: string; title: string } | null) => void;
  confirmRenameChat: () => void;

  projectToDelete: string | null;
  setProjectToDelete: (value: string | null) => void;
  confirmDeleteProject: () => void;

  chatToDelete: string | null;
  setChatToDelete: (value: string | null) => void;
  confirmDeleteChat: () => void;
}

const BrainstormingDialogs: React.FC<DialogsProps> = ({
  projectToRename,
  setProjectToRename,
  newTitle,
  setNewTitle,
  confirmRenameProject,
  
  chatToRename,
  setChatToRename,
  confirmRenameChat,
  
  projectToDelete,
  setProjectToDelete,
  confirmDeleteProject,
  
  chatToDelete,
  setChatToDelete,
  confirmDeleteChat,
}) => {
  return (
    <>
      {/* Project Rename Dialog */}
      <Dialog open={projectToRename !== null} onOpenChange={(open) => !open && setProjectToRename(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename Project</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Input 
              value={newTitle} 
              onChange={(e) => setNewTitle(e.target.value)} 
              placeholder="Enter project name"
              className="w-full"
              autoFocus
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmRenameProject} disabled={!newTitle.trim()}>Rename</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Chat Rename Dialog */}
      <Dialog open={chatToRename !== null} onOpenChange={(open) => !open && setChatToRename(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename Chat</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Input 
              value={newTitle} 
              onChange={(e) => setNewTitle(e.target.value)} 
              placeholder="Enter chat name"
              className="w-full"
              autoFocus
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={confirmRenameChat} disabled={!newTitle.trim()}>Rename</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Project Delete Confirmation */}
      <AlertDialog open={projectToDelete !== null} onOpenChange={(open) => !open && setProjectToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the project.
              <br /><br />
              Note: All chats in this project will be moved to the main list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteProject} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Chat Delete Confirmation */}
      <AlertDialog open={chatToDelete !== null} onOpenChange={(open) => !open && setChatToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Chat?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the chat and all its messages.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteChat} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default BrainstormingDialogs;
