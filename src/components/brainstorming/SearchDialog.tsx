import React, { useMemo } from 'react';
import { MessageSquare } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { BrainstormingChat } from '@/services/brainstormingService';

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chats: BrainstormingChat[];
  onSelectChat: (chat: BrainstormingChat) => void;
}

export const SearchDialog: React.FC<SearchDialogProps> = ({
  open,
  onOpenChange,
  chats,
  onSelectChat,
}) => {
  // Group chats by date
  const groupedChats = useMemo(() => {
    const today: BrainstormingChat[] = [];
    const yesterday: BrainstormingChat[] = [];
    const previousDays: BrainstormingChat[] = [];

    chats.forEach(chat => {
      const date = new Date(chat.created_at);
      if (isToday(date)) {
        today.push(chat);
      } else if (isYesterday(date)) {
        yesterday.push(chat);
      } else {
        previousDays.push(chat);
      }
    });

    return { today, yesterday, previousDays };
  }, [chats]);

  const handleSelect = (chat: BrainstormingChat) => {
    onSelectChat(chat);
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search chats..." />
      <CommandList>
        <CommandEmpty>No chats found.</CommandEmpty>

        {groupedChats.today.length > 0 && (
          <CommandGroup heading="Today">
            {groupedChats.today.map(chat => (
              <CommandItem
                key={chat.id}
                value={chat.title}
                onSelect={() => handleSelect(chat)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="truncate">{chat.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {groupedChats.yesterday.length > 0 && (
          <CommandGroup heading="Yesterday">
            {groupedChats.yesterday.map(chat => (
              <CommandItem
                key={chat.id}
                value={chat.title}
                onSelect={() => handleSelect(chat)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="truncate">{chat.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {groupedChats.previousDays.length > 0 && (
          <CommandGroup heading="Previous 7 days">
            {groupedChats.previousDays.map(chat => (
              <CommandItem
                key={chat.id}
                value={chat.title}
                onSelect={() => handleSelect(chat)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="truncate">{chat.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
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
