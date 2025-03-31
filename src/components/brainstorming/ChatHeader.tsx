
import React from 'react';
import { Button } from "@/components/ui/button";
import { Paperclip } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface ChatHeaderProps {
  title: string;
  onAttachNotes: () => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ title, onAttachNotes }) => {
  return (
    <div className="px-4 py-3 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-700">
      <div className="flex items-center">
        <div className="mr-2">
          <ThemeToggle />
        </div>
        <h2 className="text-lg font-medium dark:text-white">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        <Button
          onClick={onAttachNotes}
          variant="outline"
          size="sm"
          className="flex items-center gap-2 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
        >
          <Paperclip className="h-4 w-4" />
          <span>Attach Notes</span>
        </Button>
      </div>
    </div>
  );
};

export default ChatHeader;
