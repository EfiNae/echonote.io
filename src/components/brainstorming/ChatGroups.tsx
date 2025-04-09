
import React from 'react';
import { BrainstormingChat } from '@/services/brainstormingService';
import ChatListItem from './ChatListItem';
import { BrainstormingProject } from '@/services/projectService';

interface ChatGroupsProps {
  today: BrainstormingChat[];
  yesterday: BrainstormingChat[];
  previousDays: BrainstormingChat[];
  selectedChatId: string | null;
  onSelectChat: (chat: BrainstormingChat) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onMoveChat: (chatId: string, projectId: string | null) => void;
  projects: BrainstormingProject[];
}

const ChatGroups: React.FC<ChatGroupsProps> = ({ 
  today, 
  yesterday, 
  previousDays,
  selectedChatId,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onMoveChat,
  projects
}) => {
  return (
    <>
      {/* Today's chats */}
      {today.length > 0 && (
        <div>
          <div className="chat-group-title">Today</div>
          {today.map(chat => (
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
              isSelected={selectedChatId === chat.id}
              onSelect={() => onSelectChat(chat)}
              onRename={() => onRenameChat(chat.id, chat.title)}
              onDelete={() => onDeleteChat(chat.id)}
              onMove={(projectId) => onMoveChat(chat.id, projectId)}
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
              isSelected={selectedChatId === chat.id}
              onSelect={() => onSelectChat(chat)}
              onRename={() => onRenameChat(chat.id, chat.title)}
              onDelete={() => onDeleteChat(chat.id)}
              onMove={(projectId) => onMoveChat(chat.id, projectId)}
              projects={projects}
            />
          ))}
        </div>
      )}
    </>
  );
};

export default ChatGroups;
