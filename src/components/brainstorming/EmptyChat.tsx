
import React, { useState } from 'react';
import { SendIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTheme } from '@/contexts/ThemeContext';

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
  const [isFocused, setIsFocused] = useState(false);
  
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

  return (
    <div className={`flex flex-col items-center justify-center h-full p-5 ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`}>
      <div className="mb-12 text-center">
        <h1 className={`text-3xl font-bold mb-4 ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>Brainstorming</h1>
        <p className={`text-md mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Start a new conversation to brainstorm ideas.</p>
        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Your chats will appear in the sidebar.</p>
      </div>
      
      <div className="w-full max-w-xl">
        <div className={`p-4 bg-white dark:bg-gray-800 border rounded-md ${isFocused ? 'border-primary shadow-sm' : isDarkMode ? 'border-gray-600' : 'border-gray-300'}`}>
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <Input
              placeholder="Type your message here..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleEnterKeyPress}
              className={`flex-1 rounded-md ${isDarkMode ? 'bg-gray-800 text-gray-100' : ''}`}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              disabled={isLoading}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!inputValue.trim() || isLoading}
              className={`${isDarkMode ? 'bg-primary hover:bg-primary/90' : ''}`}
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" />
              ) : (
                <SendIcon className="h-4 w-4" />
              )}
              <span className="sr-only">Send message</span>
            </Button>
          </form>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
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
    </div>
  );
};

export default EmptyChat;
