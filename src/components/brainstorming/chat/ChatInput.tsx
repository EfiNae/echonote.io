
import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { ArrowUp, Paperclip } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useTheme } from "@/contexts/ThemeContext";
import { useIsMobile } from '@/hooks/use-mobile';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  attachedNotesCount: number;
  onAttachClick?: () => void;
}

const ChatInput: React.FC<ChatInputProps> = ({ 
  onSendMessage, 
  isLoading,
  attachedNotesCount,
  onAttachClick
}) => {
  const [inputValue, setInputValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();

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
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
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
    <motion.div 
      className={`p-4 ${isDarkMode ? 'bg-[#0f172a] border-t border-gray-800' : 'bg-white border-t border-gray-100'}`}
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.3 }}
    >
      <div className="max-w-4xl mx-auto">
        <div className={`flex items-center ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} border rounded-xl px-3 py-2`}>
          {!isMobile && onAttachClick && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onAttachClick}
              className="text-gray-500 hover:text-indigo-500"
              type="button"
            >
              <Paperclip className="h-5 w-5" />
              <span className="sr-only">Attach notes</span>
            </Button>
          )}
          
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message here..."
            className={`min-h-[42px] max-h-[120px] py-2 px-3 w-full border-0 focus-visible:ring-0 resize-none ${
              isDarkMode 
                ? 'bg-transparent text-white placeholder-gray-400' 
                : 'bg-transparent text-gray-900 placeholder-gray-500'
            }`}
            rows={1}
            disabled={isLoading}
          />
          
          <Button 
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            className={`ml-2 rounded-full ${
              isDarkMode
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            } h-9 w-9 p-0 flex items-center justify-center`}
            type="button"
          >
            <ArrowUp className="h-4 w-4" />
            <span className="sr-only">Send message</span>
          </Button>
        </div>
        
        <p className={`text-center text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'} mt-2`}>
          {attachedNotesCount > 0 ? (
            <span className="font-medium">{attachedNotesCount} note{attachedNotesCount !== 1 ? 's' : ''} attached</span>
          ) : (
            "AI-powered brainstorming assistant. Press Enter to send."
          )}
          {!isMobile && (
            <span className="block mt-1 text-xs opacity-70">
              Supports markdown: **bold**, - lists, ### headings, and more.
            </span>
          )}
        </p>
      </div>
    </motion.div>
  );
};

export default ChatInput;
