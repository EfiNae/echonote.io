
import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  attachedNotesCount: number;
}

const ChatInput: React.FC<ChatInputProps> = ({ 
  onSendMessage, 
  isLoading,
  attachedNotesCount
}) => {
  const [inputValue, setInputValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSendMessage = () => {
    if (!inputValue.trim() || isLoading) return;
    
    onSendMessage(inputValue.trim());
    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Auto-resize textarea as user types
  const resizeTextarea = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  useEffect(() => {
    resizeTextarea();
  }, [inputValue]);

  // Focus textarea after sending a message
  useEffect(() => {
    if (!isLoading && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isLoading]);

  return (
    <div className="border-t p-4 bg-gray-50 dark:bg-gray-900 dark:border-gray-700">
      <div className="max-w-4xl mx-auto">
        <div className="relative rounded-lg border shadow-sm bg-white dark:bg-gray-800 dark:border-gray-700">
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message here..."
            className="min-h-[52px] max-h-[200px] py-3 px-4 w-full border-0 focus-visible:ring-0 resize-none dark:bg-gray-800 dark:text-white"
            rows={1}
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            className="absolute right-2 bottom-2"
            size="sm"
            variant={inputValue.trim() ? "default" : "ghost"}
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Send message</span>
          </Button>
        </div>
        <div className="mt-2 text-xs text-center text-gray-500 dark:text-gray-400">
          AI-powered brainstorming assistant. Press Enter to send.
          {attachedNotesCount > 0 && (
            <span> · {attachedNotesCount} note{attachedNotesCount !== 1 ? 's' : ''} attached for context</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatInput;
