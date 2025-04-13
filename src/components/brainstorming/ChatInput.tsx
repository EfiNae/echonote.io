import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useTheme } from "@/contexts/ThemeContext";
import { useIsMobile } from '@/hooks/use-mobile';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  attachedNotesCount: number;
  onToggleSidebar?: () => void;
}

const ChatInput: React.FC<ChatInputProps> = ({ 
  onSendMessage, 
  isLoading,
  attachedNotesCount,
  onToggleSidebar
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading || isSubmitting) return;
    
    // Set submitting state immediately for UI feedback
    setIsSubmitting(true);
    
    try {
      // Keep the message to send
      const messageToSend = inputValue.trim();
      
      // Clear input immediately for better UX
      setInputValue('');
      
      // Send the message
      await onSendMessage(messageToSend);
    } finally {
      // We may not need to reset this if we're navigating away
      // Only reset if we're staying on the same page
      setIsSubmitting(false);
    }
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
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 100)}px`;
    }
  };

  useEffect(() => {
    resizeTextarea();
  }, [inputValue]);

  // Focus textarea after sending a message
  useEffect(() => {
    if (!isLoading && !isSubmitting && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isLoading, isSubmitting]);

  return (
    <div className={`p-4 mt-4 ${isDarkMode ? 'bg-[#0f172a]' : 'bg-white'}`}>
      <div className="max-w-4xl mx-auto">
        <div className={`flex items-center border ${isDarkMode ? 'border-gray-700 bg-[#1e293b]' : 'border-gray-300 bg-gray-50'} rounded-2xl px-4 py-2`}>
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message here..."
            className={`min-h-[40px] max-h-[100px] py-0 px-0 w-full border-0 focus-visible:ring-0 resize-none ${
              isDarkMode 
                ? 'bg-transparent text-white placeholder-gray-400' 
                : 'bg-transparent text-gray-900 placeholder-gray-500'
            }`}
            rows={1}
            disabled={isLoading || isSubmitting}
          />
          
          {isSubmitting ? (
            <div className="ml-2 p-2">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : (
            <Button 
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading || isSubmitting}
              className={`ml-2 ${
                isDarkMode
                  ? 'text-gray-300 hover:text-indigo-400 bg-transparent hover:bg-transparent'
                  : 'text-gray-600 hover:text-indigo-500 bg-transparent hover:bg-transparent'
              } transition p-0 h-auto`}
              variant="ghost"
              size="sm"
            >
              <ArrowRight className="h-5 w-5" />
              <span className="sr-only">Send message</span>
            </Button>
          )}
        </div>
        <p className={`text-center text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'} mt-2`}>
          AI-powered brainstorming assistant. Press Enter to send.
          {attachedNotesCount > 0 && (
            <span> · {attachedNotesCount} note{attachedNotesCount !== 1 ? 's' : ''} attached for context</span>
          )}
          {!isMobile && (
            <span className="block mt-1 text-xs opacity-70">
              Supports markdown: **bold**, - lists, ### headings, and more.
            </span>
          )}
        </p>
      </div>
    </div>
  );
};

export default ChatInput;
