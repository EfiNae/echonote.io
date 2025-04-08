
import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useTheme } from "@/contexts/ThemeContext";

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
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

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
    <div className={`border-t p-4 ${isDarkMode ? 'bg-[#171E2E] border-gray-800' : 'bg-white border-gray-200'}`}>
      <div className="max-w-3xl mx-auto">
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className={`min-h-[52px] max-h-[200px] py-3 pr-12 pl-4 w-full rounded-lg resize-none ${
              isDarkMode 
                ? 'bg-[#242C3D] border-gray-700 text-gray-200 focus:ring-1 focus:ring-gray-600' 
                : 'bg-white border-gray-300 text-gray-900 focus:ring-1 focus:ring-gray-300'
            } border shadow-sm overflow-hidden focus:outline-none`}
            disabled={isLoading}
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            className={`absolute right-2 bottom-2 ${
              !inputValue.trim() || isLoading 
                ? 'opacity-50 cursor-not-allowed' 
                : 'opacity-100 hover:bg-gray-100 dark:hover:bg-gray-700'
            } bg-transparent hover:bg-transparent text-gray-500 dark:text-gray-400`}
            size="icon"
          >
            {isLoading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" />
            ) : (
              <Send className="h-5 w-5" />
            )}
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
