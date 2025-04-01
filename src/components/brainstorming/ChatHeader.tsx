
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
    <div className="px-4 py-3 border-b flex items-center justify-between bg-white dark:bg-[#171E2E] dark:border-gray-800">
      <h2 className="text-lg font-medium flex-1 dark:text-white">{title}</h2>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Button
          onClick={onAttachNotes}
          variant="outline"
          size="sm"
          className="flex items-center gap-2 dark:bg-[#242C3D] dark:text-white dark:hover:bg-[#2A3347] dark:border-gray-700"
        >
          <Paperclip className="h-4 w-4" />
          <span>Attach Notes</span>
        </Button>
      </div>
    </div>
  );
};

export default ChatHeader;
