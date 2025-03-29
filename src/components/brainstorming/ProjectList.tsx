
import React, { useState } from 'react';
import { ChevronDown, ChevronRight, MoreVertical, Edit, Trash2, MessageSquare, Folder, FolderPlus, Calendar } from 'lucide-react';
import { BrainstormingProject } from '@/services/projectService';
import { BrainstormingChat } from '@/services/brainstormingService';
import { Button } from '@/components/ui/button';
import { format, isToday, isYesterday, isSameWeek, parseISO } from 'date-fns';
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
  onRenameChat: (id: string, newTitle: string) => void;
  onDeleteChat: (id: string) => void;
  selectedChatId: string | null;
}

type ChatsByDate = {
  [key: string]: BrainstormingChat[];
};

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  chats,
  isLoading,
  onSelectChat,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onMoveChat,
  onRenameChat,
  onDeleteChat,
  selectedChatId,
}) => {
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set(projects.map(p => p.id)));
  const [movingChat, setMovingChat] = useState<{chatId: string, title: string} | null>(null);
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["today", "yesterday", "thisWeek", "older"]));

  const toggleProjectExpanded = (projectId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const toggleSectionExpanded = (section: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(section)) {
        newSet.delete(section);
      } else {
        newSet.add(section);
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
  
  const handleRenameChat = (id: string, title: string) => {
    setChatToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRenameChat = () => {
    if (chatToRename && newTitle.trim()) {
      onRenameChat(chatToRename.id, newTitle.trim());
      setChatToRename(null);
    }
  };

  const confirmDeleteChat = () => {
    if (chatToDelete) {
      onDeleteChat(chatToDelete);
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

  // Organize chats by date, excluding those in projects
  const unsortedChats = chats.filter(chat => !chat.project_id);
  
  // Group chats by date sections
  const chatsByDate: ChatsByDate = unsortedChats.reduce((acc, chat) => {
    const createdAt = parseISO(chat.created_at);
    let section: string;
    
    if (isToday(createdAt)) {
      section = 'today';
    } else if (isYesterday(createdAt)) {
      section = 'yesterday';
    } else if (isSameWeek(createdAt, new Date())) {
      section = 'thisWeek';
    } else {
      section = 'older';
    }
    
    if (!acc[section]) {
      acc[section] = [];
    }
    acc[section].push(chat);
    return acc;
  }, {} as ChatsByDate);
  
  // Sort chats within each group by date (newest first)
  Object.keys(chatsByDate).forEach(key => {
    chatsByDate[key].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  });
  
  // Create a chat item component for reuse
  const renderChatItem = (chat: BrainstormingChat, isInProject: boolean = false) => (
    <div
      key={chat.id}
      className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer ${
        selectedChatId === chat.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'
      }`}
      onClick={() => onSelectChat(chat)}
    >
      <div className={`flex items-center gap-2 flex-1 min-w-0 ${isInProject ? 'pl-4' : ''}`}>
        {isInProject ? 
          <div className="w-1 h-1 rounded-full bg-gray-400"></div> :
          <MessageSquare className="h-4 w-4 shrink-0 text-gray-500" />
        }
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
              handleRenameChat(chat.id, chat.title);
            }}
          >
            <Edit className="mr-2 h-4 w-4" />
            <span>Rename</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setMovingChat({ chatId: chat.id, title: chat.title });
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
              setChatToDelete(chat.id);
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <div className="space-y-1">
      {/* Today Section */}
      {chatsByDate.today && chatsByDate.today.length > 0 && (
        <div className="mb-3">
          <Collapsible 
            open={expandedSections.has("today")} 
            onOpenChange={() => toggleSectionExpanded("today")}
          >
            <div className="flex items-center py-1 px-2">
              <CollapsibleTrigger className="flex items-center w-full text-xs font-medium text-gray-500 hover:text-gray-700">
                {expandedSections.has("today") ? 
                  <ChevronDown className="h-3 w-3 mr-1" /> : 
                  <ChevronRight className="h-3 w-3 mr-1" />
                }
                Today
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              {chatsByDate.today.map(chat => renderChatItem(chat))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
      
      {/* Yesterday Section */}
      {chatsByDate.yesterday && chatsByDate.yesterday.length > 0 && (
        <div className="mb-3">
          <Collapsible 
            open={expandedSections.has("yesterday")} 
            onOpenChange={() => toggleSectionExpanded("yesterday")}
          >
            <div className="flex items-center py-1 px-2">
              <CollapsibleTrigger className="flex items-center w-full text-xs font-medium text-gray-500 hover:text-gray-700">
                {expandedSections.has("yesterday") ? 
                  <ChevronDown className="h-3 w-3 mr-1" /> : 
                  <ChevronRight className="h-3 w-3 mr-1" />
                }
                Yesterday
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              {chatsByDate.yesterday.map(chat => renderChatItem(chat))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
      
      {/* This Week Section */}
      {chatsByDate.thisWeek && chatsByDate.thisWeek.length > 0 && (
        <div className="mb-3">
          <Collapsible 
            open={expandedSections.has("thisWeek")} 
            onOpenChange={() => toggleSectionExpanded("thisWeek")}
          >
            <div className="flex items-center py-1 px-2">
              <CollapsibleTrigger className="flex items-center w-full text-xs font-medium text-gray-500 hover:text-gray-700">
                {expandedSections.has("thisWeek") ? 
                  <ChevronDown className="h-3 w-3 mr-1" /> : 
                  <ChevronRight className="h-3 w-3 mr-1" />
                }
                This Week
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              {chatsByDate.thisWeek.map(chat => renderChatItem(chat))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
      
      {/* Older Section */}
      {chatsByDate.older && chatsByDate.older.length > 0 && (
        <div className="mb-3">
          <Collapsible 
            open={expandedSections.has("older")} 
            onOpenChange={() => toggleSectionExpanded("older")}
          >
            <div className="flex items-center py-1 px-2">
              <CollapsibleTrigger className="flex items-center w-full text-xs font-medium text-gray-500 hover:text-gray-700">
                {expandedSections.has("older") ? 
                  <ChevronDown className="h-3 w-3 mr-1" /> : 
                  <ChevronRight className="h-3 w-3 mr-1" />
                }
                Older
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              {chatsByDate.older.map(chat => renderChatItem(chat))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}

      {/* Projects as folders */}
      {projects.length > 0 && (
        <div className="mt-4 mb-3">
          {projects.map(project => (
            <Collapsible 
              key={project.id} 
              open={expandedProjects.has(project.id)} 
              onOpenChange={() => toggleProjectExpanded(project.id)}
              className="mb-1"
            >
              <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer">
                <CollapsibleTrigger className="flex items-center flex-grow text-sm font-medium" asChild>
                  <button className="flex items-center w-full text-left" onClick={(e) => toggleProjectExpanded(project.id, e)}>
                    {expandedProjects.has(project.id) ? (
                      <ChevronDown className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
                    ) : (
                      <ChevronRight className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
                    )}
                    <Folder className="h-4 w-4 mr-1.5 flex-shrink-0 text-gray-500" />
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

              <CollapsibleContent className="pl-2 space-y-1 animate-accordion-down">
                {chats.filter(chat => chat.project_id === project.id).length > 0 ? (
                  chats
                    .filter(chat => chat.project_id === project.id)
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map(chat => renderChatItem(chat, true))
                ) : (
                  <div className="text-gray-400 text-xs italic py-2 px-2">No chats in this project</div>
                )}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      )}

      {/* Create New Project Button */}
      <Button 
        variant="outline" 
        size="sm"
        className="w-full mt-3 text-sm mb-4"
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
