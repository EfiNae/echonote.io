
import { useState } from 'react';
import { BrainstormingChat } from '@/services/brainstormingService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, Trash2, Calendar } from "lucide-react";
import { format } from "date-fns";

interface BrainstormingListProps {
  chats: BrainstormingChat[];
  isLoading: boolean;
  onDelete: (id: string) => void;
  onSelect: (chat: BrainstormingChat) => void;
}

export const BrainstormingList = ({ chats, isLoading, onDelete, onSelect }: BrainstormingListProps) => {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    if (deleteConfirmId === id) {
      onDelete(id);
      setDeleteConfirmId(null);
    } else {
      setDeleteConfirmId(id);
      // Auto-reset after 3 seconds
      setTimeout(() => setDeleteConfirmId(null), 3000);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="h-40 animate-pulse bg-muted">
            <CardContent className="flex items-center justify-center h-full text-muted-foreground">
              Loading...
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (chats.length === 0) {
    return (
      <Card className="w-full">
        <CardContent className="flex flex-col items-center justify-center h-40 text-center p-6">
          <MessageSquare className="h-10 w-10 text-muted-foreground mb-2" />
          <h3 className="font-medium text-lg">No brainstorming sessions yet</h3>
          <p className="text-muted-foreground mt-1">
            Create your first brainstorming session to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {chats.map((chat) => (
        <Card key={chat.id} className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg line-clamp-1">{chat.title}</CardTitle>
            <CardDescription className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {format(new Date(chat.created_at), 'MMM d, yyyy')}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {chat.note_ids?.length ? `${chat.note_ids.length} linked notes` : 'No linked notes'}
            </p>
          </CardContent>
          <CardFooter className="flex justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSelect(chat)}
              className="flex-1 mr-2"
            >
              <MessageSquare className="h-4 w-4 mr-2" /> Open
            </Button>
            <Button
              variant={deleteConfirmId === chat.id ? "destructive" : "outline"}
              size="sm"
              onClick={() => handleDelete(chat.id)}
              className="w-10 p-0"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
};
