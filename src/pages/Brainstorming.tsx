
import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { BrainstormingChat } from "@/components/brainstorming/BrainstormingChat";
import { useBrainstormingChats } from "@/hooks/useBrainstormingChats";
import { useProjects } from "@/hooks/useProjects";
import { MessageSquare, Plus, Search, ChevronRight, ChevronDown, Folder, FolderPlus } from "lucide-react";
import { BrainstormingChat as BrainstormingChatType } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Sidebar from '@/components/dashboard/Sidebar';
import { useProfile } from '@/hooks/useProfile';
import { useGroups } from '@/hooks/useGroups';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { format, isToday, isYesterday, isThisWeek, isThisMonth } from 'date-fns';
import { MoreVertical, Edit, Trash2, Send } from 'lucide-react';

const Brainstorming = () => {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const { data: groups = [] } = useGroups();
  const { 
    chats, 
    isLoading: isChatsLoading, 
    createChat, 
    deleteChat, 
    updateChat,
    moveToProject,
    isDeleting 
  } = useBrainstormingChats();
  const { 
    projects, 
    isLoading: isProjectsLoading,
    createProject,
    updateProject,
    deleteProject
  } = useProjects();
  
  const [isCreating, setIsCreating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set(projects.map(p => p.id)));
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);
  const chatContentRef = useRef<HTMLDivElement>(null);
  const [newChatInput, setNewChatInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        navigate("/auth");
      } else {
        setIsAuthenticated(true);
      }
      setAuthChecking(false);
    };
    
    checkAuth();
  }, [navigate]);

  // Scroll chat to bottom when selecting a new chat
  useEffect(() => {
    if (selectedChat && chatContentRef.current) {
      const scrollElement = chatContentRef.current.querySelector('.chat-messages');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [selectedChat]);

  // If the selected chat is deleted, clear the selection
  useEffect(() => {
    if (selectedChat && !chats.find(chat => chat.id === selectedChat)) {
      setSelectedChat(null);
    }
  }, [chats, selectedChat]);

  // Auto grow the textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [newChatInput]);

  const handleCreateChat = async (initialMessage?: string) => {
    setIsCreating(true);
    try {
      const newChat = await createChat({ title: initialMessage ? initialMessage.substring(0, 30) : "New Brainstorm" });
      if (newChat && newChat.id) {
        setSelectedChat(newChat.id);
        setNewChatInput('');
      }
    } catch (error) {
      console.error('Error creating chat:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendNewMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newChatInput.trim() && !isCreating) {
      await handleCreateChat(newChatInput.trim());
    }
  };

  const handleCreateProject = async () => {
    try {
      await createProject("New Project");
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const toggleProjectExpanded = (projectId: string, event: React.MouseEvent) => {
    event.stopPropagation();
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

  const handleSelectChat = (chat: BrainstormingChatType) => {
    setSelectedChat(chat.id);
  };

  const handleRenameProject = (id: string, title: string) => {
    setProjectToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRenameProject = () => {
    if (projectToRename && newTitle.trim()) {
      updateProject({ id: projectToRename.id, updates: { title: newTitle.trim() } });
      setProjectToRename(null);
    }
  };

  const handleRenameChat = (id: string, title: string) => {
    setChatToRename({ id, title });
    setNewTitle(title);
  };

  const confirmRenameChat = () => {
    if (chatToRename && newTitle.trim()) {
      updateChat({ id: chatToRename.id, updates: { title: newTitle.trim() } });
      setChatToRename(null);
    }
  };

  const handleDeleteProject = (id: string) => {
    setProjectToDelete(id);
  };

  const confirmDeleteProject = () => {
    if (projectToDelete) {
      deleteProject(projectToDelete);
      setProjectToDelete(null);
    }
  };

  const handleDeleteChat = (id: string) => {
    setChatToDelete(id);
  };

  const confirmDeleteChat = async () => {
    if (chatToDelete) {
      if (selectedChat === chatToDelete) {
        setSelectedChat(null);
      }
      try {
        await deleteChat(chatToDelete);
        setChatToDelete(null);
      } catch (error) {
        console.error('Error deleting chat:', error);
      }
    }
  };

  const handleMoveChat = (chatId: string, projectId: string | null) => {
    moveToProject({ chatId, projectId });
  };

  // Filter chats based on search query
  const filteredChats = chats.filter(chat => 
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group chats by date
  const groupChatsByDate = () => {
    const today: BrainstormingChatType[] = [];
    const yesterday: BrainstormingChatType[] = [];
    const previousDays: BrainstormingChatType[] = [];
    
    filteredChats.forEach(chat => {
      if (!chat.project_id) {
        const date = new Date(chat.created_at);
        if (isToday(date)) {
          today.push(chat);
        } else if (isYesterday(date)) {
          yesterday.push(chat);
        } else {
          previousDays.push(chat);
        }
      }
    });
    
    return { today, yesterday, previousDays };
  };

  const { today, yesterday, previousDays } = groupChatsByDate();

  // Find selected chat
  const currentChat = chats.find(chat => chat.id === selectedChat);

  // Show loading state while checking authentication
  if (authChecking) {
    return <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>;
  }

  const isLoading = isChatsLoading || isProjectsLoading;

  // Authenticated users will see the brainstorming interface
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Main EchoNote Sidebar */}
      <Sidebar 
        profile={profile} 
        selectedGroup={selectedGroup}
        groups={groups}
        setSelectedGroup={setSelectedGroup}
      />
      
      {/* Brainstorming sidebar panel - redesigned to match ChatGPT layout */}
      <div className="w-64 border-r bg-white overflow-y-auto flex flex-col animate-fade-in">
        <div className="p-3 border-b">
          <Button 
            onClick={() => handleCreateChat()} 
            disabled={isCreating}
            className="w-full flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
          
          {/* Search input */}
          <div className="mt-3 relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-1">
              {/* Projects first */}
              {projects.length > 0 && (
                <div>
                  <div className="chat-group-title">Projects</div>
                  {projects.map(project => (
                    <ProjectFolder 
                      key={project.id}
                      project={project}
                      chats={filteredChats.filter(chat => chat.project_id === project.id)}
                      isExpanded={expandedProjects.has(project.id)}
                      selectedChatId={selectedChat}
                      onExpandToggle={(e) => toggleProjectExpanded(project.id, e)}
                      onSelectChat={handleSelectChat}
                      onRenameProject={() => handleRenameProject(project.id, project.title)}
                      onDeleteProject={() => handleDeleteProject(project.id)}
                      onRenameChat={(chatId, title) => handleRenameChat(chatId, title)}
                      onDeleteChat={(chatId) => handleDeleteChat(chatId)}
                      onMoveChat={(chatId, projectId) => handleMoveChat(chatId, projectId)}
                      projects={projects}
                    />
                  ))}
                  
                  {/* Button to create new project */}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full mt-2 text-sm flex items-center justify-center"
                    onClick={handleCreateProject}
                  >
                    <FolderPlus className="h-4 w-4 mr-2" />
                    New Project
                  </Button>
                </div>
              )}

              {/* Today's chats */}
              {today.length > 0 && (
                <div>
                  <div className="chat-group-title">Today</div>
                  {today.map(chat => (
                    <ChatListItem 
                      key={chat.id}
                      chat={chat}
                      isSelected={selectedChat === chat.id}
                      onSelect={() => handleSelectChat(chat)}
                      onRename={() => handleRenameChat(chat.id, chat.title)}
                      onDelete={() => handleDeleteChat(chat.id)}
                      onMove={(projectId) => handleMoveChat(chat.id, projectId)}
                      projects={projects}
                    />
                  ))}
                </div>
              )}
              
              {/* Yesterday's chats */}
              {yesterday.length > 0 && (
                <div>
                  <div className="chat-group-title">Yesterday</div>
                  {yesterday.map(chat => (
                    <ChatListItem 
                      key={chat.id}
                      chat={chat}
                      isSelected={selectedChat === chat.id}
                      onSelect={() => handleSelectChat(chat)}
                      onRename={() => handleRenameChat(chat.id, chat.title)}
                      onDelete={() => handleDeleteChat(chat.id)}
                      onMove={(projectId) => handleMoveChat(chat.id, projectId)}
                      projects={projects}
                    />
                  ))}
                </div>
              )}
              
              {/* Previous 7 days chats */}
              {previousDays.length > 0 && (
                <div>
                  <div className="chat-group-title">Previous 7 Days</div>
                  {previousDays.map(chat => (
                    <ChatListItem 
                      key={chat.id}
                      chat={chat}
                      isSelected={selectedChat === chat.id}
                      onSelect={() => handleSelectChat(chat)}
                      onRename={() => handleRenameChat(chat.id, chat.title)}
                      onDelete={() => handleDeleteChat(chat.id)}
                      onMove={(projectId) => handleMoveChat(chat.id, projectId)}
                      projects={projects}
                    />
                  ))}
                </div>
              )}

              {/* Only show project button if there are no projects yet */}
              {projects.length === 0 && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full mt-4 text-sm flex items-center justify-center"
                  onClick={handleCreateProject}
                >
                  <FolderPlus className="h-4 w-4 mr-2" />
                  New Project
                </Button>
              )}
            </div>
          )}
        </div>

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
      </div>
      
      {/* Chat content area */}
      <div className="flex-1 flex flex-col animate-fade-in" ref={chatContentRef}>
        {selectedChat && currentChat ? (
          <BrainstormingChat chatId={currentChat.id} title={currentChat.title} />
        ) : (
          <div className="flex-1 flex flex-col justify-between">
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md">
                <h3 className="text-2xl font-medium text-gray-800 mb-2">What can I help with?</h3>
              </div>
            </div>
            <div className="p-4 border-t">
              <form onSubmit={handleSendNewMessage} className="relative">
                <Textarea
                  ref={textareaRef}
                  value={newChatInput}
                  onChange={(e) => setNewChatInput(e.target.value)}
                  placeholder="Ask anything..."
                  className="w-full pr-10 resize-none min-h-[56px] max-h-[200px] py-3 px-4 rounded-lg border border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendNewMessage(e);
                    }
                  }}
                />
                <Button 
                  type="submit"
                  size="icon"
                  className="absolute right-3 bottom-[13px]"
                  disabled={!newChatInput.trim() || isCreating}
                >
                  <Send className="h-5 w-5" />
                  <span className="sr-only">Send</span>
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Chat List Item component
interface ChatListItemProps {
  chat: BrainstormingChatType;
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

// Project Folder component
interface ProjectFolderProps {
  project: BrainstormingProject;
  chats: BrainstormingChatType[];
  isExpanded: boolean;
  selectedChatId: string | null;
  onExpandToggle: (e: React.MouseEvent) => void;
  onSelectChat: (chat: BrainstormingChatType) => void;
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
              <div
                key={chat.id}
                className={`chat-list-item group ${selectedChatId === chat.id ? 'bg-primary/10 text-primary' : ''}`}
                onClick={() => onSelectChat(chat)}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-gray-400 mr-2.5"></div>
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
                        onRenameChat(chat.id, chat.title);
                      }}
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      <span>Rename</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveChat(chat.id, null);
                      }}
                    >
                      <MessageSquare className="mr-2 h-4 w-4" />
                      <span>Move to main list</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer text-red-600"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                      }}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))
          ) : (
            <div className="text-gray-400 text-xs italic py-2 px-2">No chats in this project</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Brainstorming;
