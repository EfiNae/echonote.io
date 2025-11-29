
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Plus, Search, FolderPlus, ArrowLeft, PanelLeftClose } from "lucide-react";
import { Input } from "@/components/ui/input";
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import ProjectFolder from './ProjectFolder';
import ChatGroups from './ChatGroups';
import { SearchDialog } from './SearchDialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface BrainstormingSidebarProps {
  projects: BrainstormingProject[];
  chats: BrainstormingChat[];
  isLoading: boolean;
  selectedChat: string | null;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  expandedProjects: Set<string>;
  toggleProjectExpanded: (projectId: string, event: React.MouseEvent) => void;
  handleCreateChat: () => void;
  handleCreateProject: () => void;
  handleSelectChat: (chat: BrainstormingChat) => void;
  handleRenameProject: (id: string, title: string) => void;
  handleDeleteProject: (id: string) => void;
  handleRenameChat: (id: string, title: string) => void;
  handleDeleteChat: (id: string) => void;
  handleMoveChat: (chatId: string, projectId: string | null) => void;
  isCreating: boolean;
  onClose?: () => void; // Optional prop for mobile close button
  onToggleSidebar?: () => void; // Toggle sidebar collapse
}

const BrainStormingSidebar: React.FC<BrainstormingSidebarProps> = ({
  projects,
  chats,
  isLoading,
  selectedChat,
  searchQuery,
  setSearchQuery,
  expandedProjects,
  toggleProjectExpanded,
  handleCreateChat,
  handleCreateProject,
  handleSelectChat,
  handleRenameProject,
  handleDeleteProject,
  handleRenameChat,
  handleDeleteChat,
  handleMoveChat,
  isCreating,
  onClose,
  onToggleSidebar,
}) => {
  const isMobile = useIsMobile();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Keyboard shortcut for search (Cmd+K or Ctrl+K)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  // Filter chats based on search query
  const filteredChats = chats.filter(chat =>
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group chats by date
  const groupChatsByDate = () => {
    const today: BrainstormingChat[] = [];
    const yesterday: BrainstormingChat[] = [];
    const previousDays: BrainstormingChat[] = [];
    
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

  return (
    <div className={`border-r border-border bg-card flex flex-col animate-fade-in ${isMobile ? 'w-full h-full' : 'w-[280px]'}`}>
      {/* Header with back button and logo/title */}
      <div className="px-3 py-2 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isMobile && onClose && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-7 w-7 -ml-1"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          {!isMobile && (
            <div className="text-base font-semibold tracking-tight">EchoNote</div>
          )}
        </div>
        {!isMobile && onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Close sidebar"
          >
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Action buttons - New Chat + Search with text labels like Claude */}
      <div className="px-2 pt-2 pb-1">
        {/* New Chat Button */}
        <button
          onClick={handleCreateChat}
          disabled={isCreating}
          className="w-full flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-muted/50 text-foreground transition-colors"
        >
          <div className="h-5 w-5 rounded-full bg-primary/80 flex items-center justify-center flex-shrink-0">
            <Plus className="h-3 w-3 text-primary-foreground" />
          </div>
          <span className="text-sm">New chat</span>
        </button>

        {/* Search Button */}
        <button
          onClick={() => setIsSearchOpen(true)}
          className="w-full flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-muted/50 text-foreground transition-colors"
        >
          <Search className="h-5 w-5" strokeWidth={1.5} />
          <span className="text-sm">Search chats</span>
        </button>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="px-2 py-1">
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Projects section */}
              {projects.length > 0 && (
                <div>
                  <div className="px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    Projects
                  </div>
                  <div className="space-y-0">
                    {projects.map(project => (
                      <ProjectFolder
                        key={project.id}
                        project={project}
                        chats={filteredChats.filter(chat => chat.project_id === project.id)}
                        isExpanded={expandedProjects.has(project.id)}
                        selectedChatId={selectedChat}
                        onExpandToggle={(e) => toggleProjectExpanded(project.id, e)}
                        onSelectChat={(chat) => {
                          handleSelectChat(chat);
                          if (isMobile && onClose) onClose();
                        }}
                        onRenameProject={() => handleRenameProject(project.id, project.title)}
                        onDeleteProject={() => handleDeleteProject(project.id)}
                        onRenameChat={(chatId, title) => handleRenameChat(chatId, title)}
                        onDeleteChat={(chatId) => handleDeleteChat(chatId)}
                        onMoveChat={(chatId, projectId) => handleMoveChat(chatId, projectId)}
                        projects={projects}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Recents section */}
              {(today.length > 0 || yesterday.length > 0 || previousDays.length > 0) && (
                <div>
                  <div className="px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    Recents
                  </div>
                  <ChatGroups
                    today={today}
                    yesterday={yesterday}
                    previousDays={previousDays}
                    selectedChatId={selectedChat}
                    onSelectChat={(chat) => {
                      handleSelectChat(chat);
                      if (isMobile && onClose) onClose();
                    }}
                    onRenameChat={handleRenameChat}
                    onDeleteChat={handleDeleteChat}
                    onMoveChat={handleMoveChat}
                    projects={projects}
                  />
                </div>
              )}

              {/* New Project button */}
              <button
                onClick={handleCreateProject}
                className="w-full flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors"
              >
                <FolderPlus className="h-5 w-5" strokeWidth={1.5} />
                <span className="text-sm">New Project</span>
              </button>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Search Dialog */}
      <SearchDialog
        open={isSearchOpen}
        onOpenChange={setIsSearchOpen}
        chats={chats}
        onSelectChat={(chat) => {
          handleSelectChat(chat);
          setIsSearchOpen(false);
          if (isMobile && onClose) onClose();
        }}
      />
    </div>
  );
};

// Helper functions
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

export default BrainstormingSidebar;
