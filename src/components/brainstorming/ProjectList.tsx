
import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FolderPlus, MoreVertical, Edit, Trash2, FolderOpen } from 'lucide-react';
import { BrainstormingProject } from '@/services/projectService';
import { BrainstormingChat } from '@/services/brainstormingService';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
} from "@/components/ui/alert-dialog";
import { toast } from '@/hooks/use-toast';

interface ProjectListProps {
  projects: BrainstormingProject[];
  chats: BrainstormingChat[];
  isLoading: boolean;
  onSelectChat: (chat: BrainstormingChat) => void;
  onCreateProject: () => void;
  onRenameProject: (id: string, newTitle: string) => void;
  onDeleteProject: (id: string) => void;
  onMoveChat: (chatId: string, projectId: string | null) => void;
  selectedChatId: string | null;
}

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  chats,
  isLoading,
  onSelectChat,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onMoveChat,
  selectedChatId,
}) => {
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set(projects.map(p => p.id)));
  const [movingChat, setMovingChat] = useState<{chatId: string, title: string} | null>(null);

  const toggleProjectExpanded = (projectId: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const handleRenameProject = (id: string, title: string) => {
    setProjectToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRenameProject = () => {
    if (projectToRename && newTitle.trim()) {
      onRenameProject(projectToRename.id, newTitle.trim());
      setProjectToRename(null);
    }
  };

  const confirmDeleteProject = () => {
    if (projectToDelete) {
      const chatsInProject = chats.filter(chat => chat.project_id === projectToDelete);
      if (chatsInProject.length > 0) {
        toast({
          title: "Cannot delete project",
          description: `This project contains ${chatsInProject.length} chat(s). Move or delete them first.`,
          variant: "destructive"
        });
      } else {
        onDeleteProject(projectToDelete);
      }
      setProjectToDelete(null);
    }
  };

  // Group chats by project
  const chatsByProject = projects.reduce((acc, project) => {
    acc[project.id] = chats.filter(chat => chat.project_id === project.id);
    return acc;
  }, {} as Record<string, BrainstormingChat[]>);

  // Unsorted chats (no project)
  const unsortedChats = chats.filter(chat => !chat.project_id);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-2 px-1">
      {projects.length > 0 && projects.map(project => (
        <Collapsible 
          key={project.id} 
          open={expandedProjects.has(project.id)} 
          onOpenChange={() => toggleProjectExpanded(project.id)}
          className="mb-1"
        >
          <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer">
            <CollapsibleTrigger className="flex items-center flex-grow text-sm font-medium" asChild>
              <button className="flex items-center w-full text-left">
                {expandedProjects.has(project.id) ? (
                  <ChevronDown className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
                )}
                <FolderOpen className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
                <span className="truncate">{project.title}</span>
              </button>
            </CollapsibleTrigger>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 hover:opacity-100">
                  <MoreVertical className="h-4 w-4" />
                  <span className="sr-only">More options</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => handleRenameProject(project.id, project.title)}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  <span>Rename project</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer text-red-600"
                  onClick={() => setProjectToDelete(project.id)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  <span>Delete project</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <CollapsibleContent className="ml-6 space-y-1 animate-accordion-down">
            {chatsByProject[project.id] && chatsByProject[project.id].length > 0 ? (
              chatsByProject[project.id].map(chat => (
                <div
                  key={chat.id}
                  className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer ${
                    selectedChatId === chat.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'
                  }`}
                  onClick={() => onSelectChat(chat)}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                    <div className="truncate text-sm">{chat.title}</div>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-3 w-3" />
                        <span className="sr-only">More options</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMovingChat({ chatId: chat.id, title: chat.title });
                        }}
                      >
                        <span>Move to project</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            ) : (
              <div className="text-gray-400 text-xs italic py-2 px-2">No chats in this project</div>
            )}
          </CollapsibleContent>
        </Collapsible>
      ))}

      {/* Unsorted Chats Section */}
      <Collapsible defaultOpen className="mb-1">
        <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer">
          <CollapsibleTrigger className="flex items-center flex-grow text-sm font-medium" asChild>
            <button className="flex items-center w-full text-left">
              <ChevronDown className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
              <span className="truncate">Unsorted</span>
            </button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent className="ml-6 space-y-1 animate-accordion-down">
          {unsortedChats.length > 0 ? (
            unsortedChats.map(chat => (
              <div
                key={chat.id}
                className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer ${
                  selectedChatId === chat.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'
                }`}
                onClick={() => onSelectChat(chat)}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                  <div className="truncate text-sm">{chat.title}</div>
                </div>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="h-3 w-3" />
                      <span className="sr-only">More options</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMovingChat({ chatId: chat.id, title: chat.title });
                      }}
                    >
                      <span>Move to project</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))
          ) : (
            <div className="text-gray-400 text-xs italic py-2 px-2">No unsorted chats</div>
          )}
        </CollapsibleContent>
      </Collapsible>

      {/* Create New Project Button */}
      <Button 
        variant="outline" 
        size="sm"
        className="w-full mt-2 text-sm"
        onClick={onCreateProject}
      >
        <FolderPlus className="h-4 w-4 mr-1" />
        New Project
      </Button>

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
      
      {/* Project Delete Confirmation */}
      <AlertDialog open={projectToDelete !== null} onOpenChange={(open) => !open && setProjectToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the project.
              <br /><br />
              Note: You can only delete empty projects. If the project contains chats, you need to move or delete them first.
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

      {/* Move Chat to Project Dialog */}
      <Dialog open={movingChat !== null} onOpenChange={(open) => !open && setMovingChat(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Move "{movingChat?.title}" to</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[300px] overflow-y-auto">
            <Button 
              variant="outline" 
              className="justify-start text-left"
              onClick={() => {
                if (movingChat) {
                  onMoveChat(movingChat.chatId, null);
                  setMovingChat(null);
                }
              }}
            >
              Unsorted
            </Button>
            {projects.map(project => (
              <Button 
                key={project.id} 
                variant="outline" 
                className="justify-start text-left"
                onClick={() => {
                  if (movingChat) {
                    onMoveChat(movingChat.chatId, project.id);
                    setMovingChat(null);
                  }
                }}
              >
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
