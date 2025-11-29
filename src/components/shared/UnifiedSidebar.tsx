import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MessageSquare, Bookmark, Settings, FolderClosed, Plus, Search, FolderPlus, ChevronRight, PanelLeftClose, PanelLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Group } from '@/types/notes';
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import ProjectFolder from '@/components/brainstorming/ProjectFolder';
import ChatGroups from '@/components/brainstorming/ChatGroups';
import { SearchDialog } from '@/components/brainstorming/SearchDialog';
import { IconNavButton } from '@/components/shared/IconNavButton';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Sidebar,
  SidebarBody,
  Logo,
  LogoIcon
} from '@/components/ui/sidebar-new';

interface UnifiedSidebarProps {
  // User profile
  profile: {
    first_name?: string;
    last_name?: string;
    user_type?: 'student' | 'professional';
    job_role?: string | null;
  } | null;

  // Dashboard-specific props
  selectedGroup?: string;
  groups?: Group[];
  setSelectedGroup?: (groupId: string) => void;

  // Brainstorming-specific props
  projects?: BrainstormingProject[];
  chats?: BrainstormingChat[];
  isChatsLoading?: boolean;
  selectedChat?: string | null;
  searchQuery?: string;
  setSearchQuery?: (value: string) => void;
  expandedProjects?: Set<string>;
  toggleProjectExpanded?: (projectId: string, event: React.MouseEvent) => void;
  handleCreateChat?: () => void;
  handleCreateProject?: () => void;
  handleSelectChat?: (chat: BrainstormingChat) => void;
  handleRenameProject?: (id: string, title: string) => void;
  handleDeleteProject?: (id: string) => void;
  handleRenameChat?: (id: string, title: string) => void;
  handleDeleteChat?: (id: string) => void;
  handleMoveChat?: (chatId: string, projectId: string | null) => void;
  isCreating?: boolean;

  // Mobile
  isMobileSheet?: boolean;
  onClose?: () => void;
}

const UnifiedSidebar: React.FC<UnifiedSidebarProps> = ({
  profile,
  selectedGroup = 'all',
  groups = [],
  setSelectedGroup,
  projects = [],
  chats = [],
  isChatsLoading = false,
  selectedChat,
  searchQuery = '',
  setSearchQuery,
  expandedProjects = new Set(),
  toggleProjectExpanded,
  handleCreateChat,
  handleCreateProject,
  handleSelectChat,
  handleRenameProject,
  handleDeleteProject,
  handleRenameChat,
  handleDeleteChat,
  handleMoveChat,
  isCreating = false,
  isMobileSheet = false,
  onClose,
}) => {
  const location = useLocation();
  const [open, setOpen] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Determine which route we're on
  const isBrainstormingRoute = location.pathname.startsWith('/brainstorming');
  const isDashboardRoute = location.pathname === '/';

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

  // Main navigation links - using strokeWidth={1.5} for lighter icons like Claude
  const mainLinks = [
    {
      label: "Dashboard",
      href: "/",
      icon: <Home className="h-5 w-5 flex-shrink-0" strokeWidth={1.5} />,
    },
    {
      label: "Brainstorming",
      href: "/brainstorming",
      icon: <MessageSquare className="h-5 w-5 flex-shrink-0" strokeWidth={1.5} />,
    },
    {
      label: "Saved",
      href: "/saved",
      icon: <Bookmark className="h-5 w-5 flex-shrink-0" strokeWidth={1.5} />,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: <Settings className="h-5 w-5 flex-shrink-0" strokeWidth={1.5} />,
    },
  ];

  const handleCreateGroup = () => {
    console.log("Create new group");
    // Implement group creation logic here
  };

  // Filter chats for brainstorming view
  const filteredChats = chats.filter(chat =>
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group chats by date for brainstorming view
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

  // Mobile sheet version
  if (isMobileSheet) {
    return (
      <div className="h-full flex flex-col overflow-hidden bg-card">
        <div className="p-4 border-b border-border">
          <Logo />
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Main Navigation */}
          <div className="p-4">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              NAVIGATION
            </div>
            <div className="flex flex-col gap-2">
              {mainLinks.map((link) => {
                const isActive = link.href === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(link.href);

                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={onClose}
                    className={`flex items-center gap-3 py-2.5 px-3 rounded-lg transition-all duration-300 ${
                      isActive
                        ? 'bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 text-primary font-medium border-l-2 border-primary'
                        : 'hover:bg-surface text-foreground'
                    }`}
                  >
                    {link.icon}
                    <span className="text-sm">{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Conditional content based on route */}
          {isBrainstormingRoute && (
            <div className="border-t border-border pt-4">
              {/* New Chat Button */}
              <div className="px-4 mb-3">
                <div className="relative group/btn">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/40 via-primary/50 to-primary/40 rounded-xl opacity-70 group-hover/btn:opacity-100 blur transition-all duration-300" />
                  <Button
                    onClick={handleCreateChat}
                    disabled={isCreating}
                    className="relative w-full flex items-center justify-center gap-2 h-10 bg-gradient-to-br from-primary via-primary to-primary/90 hover:from-primary-hover hover:via-primary-hover hover:to-primary-hover text-primary-foreground font-semibold shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl"
                  >
                    <Plus className="h-4 w-4" />
                    New Chat
                  </Button>
                </div>
              </div>

              {/* Search input */}
              <div className="px-4 mb-3">
                <div className="relative group/search">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/30 to-primary/20 rounded-xl opacity-0 group-focus-within/search:opacity-100 blur transition-all duration-300" />
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search chats..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery?.(e.target.value)}
                      className="relative w-full pl-9 h-10 bg-surface/80 backdrop-blur-sm border-border/60 text-foreground placeholder:text-muted-foreground rounded-xl focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                    />
                  </div>
                </div>
              </div>

              {/* Chat list */}
              <div className="px-4 space-y-1">
                {isChatsLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {/* Projects */}
                    {projects.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                          Projects
                        </div>
                        {projects.map(project => (
                          <ProjectFolder
                            key={project.id}
                            project={project}
                            chats={filteredChats.filter(chat => chat.project_id === project.id)}
                            isExpanded={expandedProjects.has(project.id)}
                            selectedChatId={selectedChat}
                            onExpandToggle={(e) => toggleProjectExpanded?.(project.id, e)}
                            onSelectChat={(chat) => {
                              handleSelectChat?.(chat);
                              onClose?.();
                            }}
                            onRenameProject={() => handleRenameProject?.(project.id, project.title)}
                            onDeleteProject={() => handleDeleteProject?.(project.id)}
                            onRenameChat={(chatId, title) => handleRenameChat?.(chatId, title)}
                            onDeleteChat={(chatId) => handleDeleteChat?.(chatId)}
                            onMoveChat={(chatId, projectId) => handleMoveChat?.(chatId, projectId)}
                            projects={projects}
                          />
                        ))}
                      </div>
                    )}

                    {/* Grouped chats */}
                    <ChatGroups
                      today={today}
                      yesterday={yesterday}
                      previousDays={previousDays}
                      selectedChatId={selectedChat}
                      onSelectChat={(chat) => {
                        handleSelectChat?.(chat);
                        onClose?.();
                      }}
                      onRenameChat={handleRenameChat!}
                      onDeleteChat={handleDeleteChat!}
                      onMoveChat={handleMoveChat!}
                      projects={projects}
                    />

                    {/* New Project Button */}
                    <div className="relative group/btn mt-3">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-primary/10 rounded-lg opacity-0 group-hover/btn:opacity-100 blur transition-all duration-300" />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="relative w-full text-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface transition-all duration-300 rounded-lg"
                        onClick={handleCreateProject}
                      >
                        <FolderPlus className="h-4 w-4 mr-2" />
                        New Project
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {isDashboardRoute && setSelectedGroup && (
            <div className="border-t border-border pt-4">
              {/* Groups Section */}
              <div className="px-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    GROUPS
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-primary transition-colors rounded-md hover:bg-surface"
                    onClick={handleCreateGroup}
                    title="Create new group"
                  >
                    <Plus size={16} />
                  </Button>
                </div>
                <div className="flex flex-col gap-2">
                  {groups.map(group => (
                    <div key={group.id} className="relative group">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/30 to-primary/20 rounded-lg opacity-0 group-hover:opacity-100 blur-sm transition-all duration-300" />
                      <button
                        onClick={() => setSelectedGroup(group.id)}
                        className={`relative flex items-center gap-2 py-2 px-3 rounded-lg w-full transition-all duration-300 ${
                          selectedGroup === group.id
                            ? 'bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 text-primary font-medium border-l-2 border-primary'
                            : 'text-foreground hover:bg-surface hover:text-primary'
                        }`}
                      >
                        <FolderClosed className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm">{group.name}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User profile */}
        {profile && (
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-primary-foreground font-semibold shadow-sm">
                {profile.first_name?.[0]}{profile.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {profile.first_name} {profile.last_name}
                </p>
                <span className="inline-block text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  {profile.job_role || (profile.user_type === 'student' ? 'Student' : 'Professional')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Desktop version with collapsible sidebar
  return (
    <Sidebar open={open} setOpen={setOpen}>
      <SidebarBody className="justify-between gap-6 bg-card">
        <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
          {/* Logo + Toggle Button */}
          <div className={`mb-3 flex items-center ${open ? 'justify-between' : 'justify-center'}`}>
            {open && <Logo />}
            <button
              onClick={() => setOpen(!open)}
              className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title={open ? "Close sidebar" : "Open sidebar"}
            >
              {open ? <PanelLeftClose className="h-5 w-5" strokeWidth={1.5} /> : <PanelLeft className="h-5 w-5" strokeWidth={1.5} />}
            </button>
          </div>

          {/* Main Navigation - with text labels like Claude */}
          <div className="mb-2">
            <div className="flex flex-col gap-0.5">
              {mainLinks.map((link) => {
                const isActive = link.href === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(link.href);

                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    className={`relative flex items-center py-1.5 rounded-lg transition-all duration-200 ${
                      open ? 'gap-3 px-2' : 'justify-center'
                    } ${
                      isActive
                        ? 'bg-muted text-foreground font-medium'
                        : 'hover:bg-muted/50 text-foreground'
                    }`}
                  >
                    {isActive && open && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-primary" />
                    )}
                    <span className={isActive && open ? 'ml-1' : ''}>{link.icon}</span>
                    {open && <span className="text-sm">{link.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Conditional content based on route */}
          {isBrainstormingRoute && (
            <div className="border-t border-border pt-2 flex-1 flex flex-col overflow-hidden">
              {/* New Chat Button - with text like Claude */}
              <button
                onClick={() => handleCreateChat?.()}
                disabled={isCreating}
                className={`flex items-center py-1.5 rounded-lg hover:bg-muted/50 text-foreground transition-colors mb-0.5 ${
                  open ? 'gap-3 px-2' : 'justify-center'
                }`}
              >
                <div className="h-5 w-5 rounded-full bg-primary/80 flex items-center justify-center flex-shrink-0">
                  <Plus className="h-3 w-3 text-primary-foreground" />
                </div>
                {open && <span className="text-sm">New chat</span>}
              </button>

              {/* Search button - with text like Claude */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className={`flex items-center py-1.5 rounded-lg hover:bg-muted/50 text-foreground transition-colors mb-2 ${
                  open ? 'gap-3 px-2' : 'justify-center'
                }`}
              >
                <Search className="h-5 w-5" strokeWidth={1.5} />
                {open && <span className="text-sm">Search chats</span>}
              </button>

              {/* Chat list - only show when open */}
              {open && (
                <ScrollArea className="flex-1 min-h-0">
                  {isChatsLoading ? (
                    <div className="flex justify-center items-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                    </div>
                  ) : (
                    <div className="space-y-1 pr-2">
                      {/* Projects */}
                      {projects.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                            Projects
                          </div>
                          {projects.map(project => (
                            <ProjectFolder
                              key={project.id}
                              project={project}
                              chats={filteredChats.filter(chat => chat.project_id === project.id)}
                              isExpanded={expandedProjects.has(project.id)}
                              selectedChatId={selectedChat}
                              onExpandToggle={(e) => toggleProjectExpanded?.(project.id, e)}
                              onSelectChat={handleSelectChat!}
                              onRenameProject={() => handleRenameProject?.(project.id, project.title)}
                              onDeleteProject={() => handleDeleteProject?.(project.id)}
                              onRenameChat={(chatId, title) => handleRenameChat?.(chatId, title)}
                              onDeleteChat={(chatId) => handleDeleteChat?.(chatId)}
                              onMoveChat={(chatId, projectId) => handleMoveChat?.(chatId, projectId)}
                              projects={projects}
                            />
                          ))}
                        </div>
                      )}

                      {/* Grouped chats */}
                      <ChatGroups
                        today={today}
                        yesterday={yesterday}
                        previousDays={previousDays}
                        selectedChatId={selectedChat}
                        onSelectChat={handleSelectChat!}
                        onRenameChat={handleRenameChat!}
                        onDeleteChat={handleDeleteChat!}
                        onMoveChat={handleMoveChat!}
                        projects={projects}
                      />

                      {/* New Project Button */}
                      <div className="relative group/btn mt-3">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-primary/10 rounded-lg opacity-0 group-hover/btn:opacity-100 blur transition-all duration-300" />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="relative w-full text-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface transition-all duration-300 rounded-lg"
                          onClick={handleCreateProject}
                        >
                          <FolderPlus className="h-4 w-4 mr-2" strokeWidth={1.5} />
                          New Project
                        </Button>
                      </div>
                    </div>
                  )}
                </ScrollArea>
              )}
            </div>
          )}

          {isDashboardRoute && setSelectedGroup && (
            <div className="border-t border-border pt-6">
              {/* Groups Section */}
              <div className="flex items-center justify-between mb-3">
                {open && (
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2">
                    GROUPS
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-6 w-6 text-muted-foreground hover:text-primary transition-colors rounded-md hover:bg-surface ${!open ? 'mx-auto' : ''}`}
                  onClick={handleCreateGroup}
                  title="Create new group"
                >
                  <Plus size={16} strokeWidth={1.5} />
                </Button>
              </div>
              <div className="flex flex-col gap-2">
                {groups.map(group => (
                  <div key={group.id} className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/30 to-primary/20 rounded-lg opacity-0 group-hover:opacity-100 blur-sm transition-all duration-300" />
                    <button
                      onClick={() => setSelectedGroup(group.id)}
                      className={`relative flex items-center gap-2 py-2 px-3 rounded-lg w-full transition-all duration-300 ${
                        selectedGroup === group.id
                          ? 'bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 text-primary font-medium'
                          : 'text-foreground hover:bg-surface hover:text-primary'
                      }`}
                    >
                      {selectedGroup === group.id && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-gradient-to-b from-primary/80 to-primary" />
                      )}
                      <FolderClosed className={`h-4 w-4 flex-shrink-0 ${selectedGroup === group.id ? 'ml-2' : ''}`} strokeWidth={1.5} />
                      {open && (
                        <span className={`text-sm transition-all duration-150 ${selectedGroup === group.id ? 'text-primary' : ''}`}>
                          {group.name}
                        </span>
                      )}
                    </button>
                  </div>
                ))}

                {groups.length === 0 && open && (
                  <div className="text-sm text-muted-foreground px-2 py-2">
                    No groups created yet
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Section */}
        <div className="border-t border-border pt-4">
          <div className={`flex items-center ${open ? 'gap-3 px-2' : 'justify-center'}`}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-primary-foreground font-semibold shadow-sm flex-shrink-0">
              {profile?.first_name?.[0]}{profile?.last_name?.[0]}
            </div>
            {open && (
              <div className="flex flex-col min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">
                  {profile?.first_name} {profile?.last_name}
                </p>
                <span className="inline-block text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full w-fit">
                  {profile?.job_role || (profile?.user_type === 'student' ? 'Student' : 'Professional')}
                </span>
              </div>
            )}
          </div>
        </div>
      </SidebarBody>

      {/* Search Dialog */}
      {isBrainstormingRoute && (
        <SearchDialog
          open={isSearchOpen}
          onOpenChange={setIsSearchOpen}
          chats={chats}
          onSelectChat={(chat) => {
            handleSelectChat?.(chat);
            setIsSearchOpen(false);
          }}
        />
      )}
    </Sidebar>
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

export default UnifiedSidebar;
