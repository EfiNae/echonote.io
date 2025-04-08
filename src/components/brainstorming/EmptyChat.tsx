
import React, { useState, useRef, useEffect } from 'react';
import { SendIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';
import { ChatMessage } from '@/hooks/chat/types';
import MessageList from './MessageList';

interface EmptyChatProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  setInputValue: (value: string) => void;
  inputValue: string;
}

const EmptyChat: React.FC<EmptyChatProps> = ({ 
  onSendMessage, 
  isLoading, 
  setInputValue, 
  inputValue 
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [welcomeMessages, setWelcomeMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Hi there! What can I help you brainstorm today?'
    }
  ]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isLoading) {
      onSendMessage(inputValue);
    }
  };

  const handleEnterKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (inputValue.trim() && !isLoading) {
        onSendMessage(inputValue);
      }
    }
  };
  
  // Auto-resize textarea as the user types
  const resizeTextarea = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  useEffect(() => {
    resizeTextarea();
  }, [inputValue]);

  return (
    <div className={`flex flex-col h-full ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`}>
      {/* Display welcome message using the same MessageList component */}
      <div className="flex-grow overflow-auto">
        <MessageList 
          messages={welcomeMessages} 
          isLoading={false} 
        />
      </div>
      
      {/* Info boxes for "How to use" and "Ideas to try" */}
      <div className="px-4 mb-8 mt-2">
        <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className={`p-4 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-md`}>
            <h3 className={`text-lg font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>How to use</h3>
            <ul className={`text-sm space-y-2 list-disc pl-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              <li>Type your question or idea to get started</li>
              <li>Create projects to organize related chats</li>
              <li>Attach notes to provide context</li>
            </ul>
          </div>
          <div className={`p-4 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border rounded-md`}>
            <h3 className={`text-lg font-medium mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>Ideas to try</h3>
            <ul className={`text-sm space-y-2 list-disc pl-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              <li>Outline a new project or paper</li>
              <li>Explore different perspectives on a topic</li>
              <li>Get feedback on your ideas</li>
            </ul>
          </div>
        </div>
      </div>
      
      {/* ChatGPT-style input at the bottom */}
      <div className={`border-t p-4 ${isDarkMode ? 'bg-[#171E2E] border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="relative">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleEnterKeyPress}
              placeholder="Type a message..."
              className={`min-h-[52px] max-h-[200px] py-3 pr-12 pl-4 w-full rounded-lg resize-none ${
                isDarkMode 
                  ? 'bg-[#242C3D] border-gray-700 text-gray-200 focus:ring-1 focus:ring-gray-600' 
                  : 'bg-white border-gray-300 text-gray-900 focus:ring-1 focus:ring-gray-300'
              } border shadow-sm overflow-hidden focus:outline-none`}
              rows={1}
              disabled={isLoading}
            />
            <Button 
              type="submit"
              size="icon"
              className={`absolute right-2 bottom-2 ${
                !inputValue.trim() || isLoading 
                  ? 'opacity-50 cursor-not-allowed' 
                  : 'opacity-100 hover:bg-gray-100 dark:hover:bg-gray-700'
              } bg-transparent hover:bg-transparent text-gray-500 dark:text-gray-400`}
              disabled={!inputValue.trim() || isLoading}
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" />
              ) : (
                <SendIcon className="h-5 w-5" />
              )}
              <span className="sr-only">Send message</span>
            </Button>
          </form>
          <div className="mt-2 text-xs text-center text-gray-500 dark:text-gray-400">
            AI-powered brainstorming assistant. Press Enter to send.
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmptyChat;
