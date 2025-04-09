
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Plus, Search, FolderPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { BrainstormingChat } from '@/services/brainstormingService';
import { BrainstormingProject } from '@/services/projectService';
import ProjectFolder from './ProjectFolder';
import ChatGroups from './ChatGroups';
import { useIsMobile } from '@/hooks/use-mobile';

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
}

const BrainstormingSidebar: React.FC<BrainstormingSidebarProps> = ({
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
}) => {
  const isMobile = useIsMobile();
  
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
    <div className={`border-r dark:border-gray-700 bg-white dark:bg-gray-800 overflow-y-auto flex flex-col animate-fade-in ${isMobile ? 'w-full' : 'w-64'}`}>
      <div className="p-3 border-b dark:border-gray-700">
        <Button 
          onClick={handleCreateChat} 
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
            className="w-full pl-9 pr-3 py-2 text-sm dark:bg-gray-700 dark:text-gray-200 dark:placeholder-gray-400 dark:border-gray-600"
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
                <div className="chat-group-title dark:text-gray-300">Projects</div>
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
              </div>
            )}

            {/* Grouped chats */}
            <ChatGroups
              today={today}
              yesterday={yesterday}
              previousDays={previousDays}
              selectedChatId={selectedChat}
              onSelectChat={handleSelectChat}
              onRenameChat={handleRenameChat}
              onDeleteChat={handleDeleteChat}
              onMoveChat={handleMoveChat}
              projects={projects}
            />

            {/* Only show project button if there are no projects yet */}
            {projects.length === 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="w-full mt-4 text-sm flex items-center justify-center dark:text-gray-300 dark:hover:bg-gray-700"
                onClick={handleCreateProject}
              >
                <FolderPlus className="h-4 w-4 mr-2" />
                New Project
              </Button>
            )}
          </div>
        )}
      </div>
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
