
import React from 'react';
import { MessageSquare, Trash2 } from 'lucide-react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { Button } from '@/components/ui/button';

interface BrainstormingListProps {
  chats: BrainstormingChat[];
  isLoading: boolean;
  onSelect: (chat: BrainstormingChat) => void;
  onDelete: (id: string) => void;
  selectedChatId?: string | null;
}

export const BrainstormingList: React.FC<BrainstormingListProps> = ({
  chats,
  isLoading,
  onSelect,
  onDelete,
  selectedChatId
}) => {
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
    <div className="space-y-1">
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
          
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(chat.id);
            }}
          >
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Delete chat</span>
          </Button>
        </div>
      ))}
    </div>
  );
};
