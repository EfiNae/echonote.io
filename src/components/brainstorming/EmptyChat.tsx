
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useNavigate } from 'react-router-dom';
import { useTheme } from "@/contexts/ThemeContext";

interface EmptyChatProps {
  onSendMessage: (message: string) => Promise<void>;
  isLoading: boolean;
  inputValue?: string;
  setInputValue?: (value: string) => void;
}

const EmptyChat: React.FC<EmptyChatProps> = ({ 
  onSendMessage, 
  isLoading,
  inputValue = '',
  setInputValue
}) => {
  const [message, setMessage] = useState(inputValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  // Update local state when props change
  useEffect(() => {
    setMessage(inputValue);
  }, [inputValue]);

  // Sync local state with parent state
  useEffect(() => {
    if (setInputValue) {
      setInputValue(message);
    }
  }, [message, setInputValue]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
  };

  const handleSend = async () => {
    if (message.trim() && !isLoading) {
      try {
        await onSendMessage(message.trim());
        setMessage('');
      } catch (error) {
        console.error("Failed to send message:", error);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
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
  }, [message]);

  return (
    <div className="flex flex-col h-full">
      <div className={`flex-1 flex flex-col justify-center items-center px-4 ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`}>
        <div className="w-full max-w-xl text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">What can I help with?</h1>
          <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Share your thoughts, ideas, or questions, and I'll help you organize and develop them.
          </p>
        </div>
      </div>
      
      <div className={`p-4 border-t ${isDarkMode ? 'bg-[#171E2E] border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-lg border shadow-sm bg-transparent">
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              className={`min-h-[52px] max-h-[200px] py-3 px-4 w-full rounded-lg resize-none ${
                isDarkMode 
                  ? 'bg-[#242C3D] border-gray-700 text-gray-200 focus-visible:ring-gray-600' 
                  : 'bg-gray-100 border-gray-200 text-gray-900 focus-visible:ring-gray-300'
              }`}
              rows={1}
              disabled={isLoading}
            />
            <Button 
              onClick={handleSend}
              disabled={!message.trim() || isLoading}
              className={`absolute right-2 bottom-2 ${
                !message.trim() || isLoading 
                  ? 'opacity-50' 
                  : 'opacity-100'
              }`}
              size="sm"
              variant={message.trim() ? "default" : "ghost"}
            >
              <Send className="h-4 w-4" />
              <span className="sr-only">Send message</span>
            </Button>
          </div>
          <div className="mt-2 text-xs text-center text-gray-500 dark:text-gray-400">
            AI-powered brainstorming assistant. Press Enter to send.
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmptyChat;
