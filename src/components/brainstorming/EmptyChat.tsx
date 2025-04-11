
import React from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import { useIsMobile } from '@/hooks/use-mobile';
import { Menu } from 'lucide-react';
import { Button } from "@/components/ui/button";

interface EmptyChatProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  setInputValue: (value: string) => void;
  inputValue: string;
  onToggleSidebar?: () => void;
}

const EmptyChat: React.FC<EmptyChatProps> = ({ 
  onSendMessage, 
  isLoading,
  setInputValue,
  inputValue,
  onToggleSidebar,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onSendMessage(inputValue);
    }
  };

  return (
    <div className={`flex flex-col p-4 ${isMobile ? 'pt-2' : 'pt-8'} h-full items-center justify-between dark:bg-gray-900 max-w-4xl mx-auto w-full`}>
      {isMobile && onToggleSidebar && (
        <div className="w-full flex justify-start mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="self-start"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      )}
      
      <div className="flex flex-col items-center justify-center text-center">
        <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'} mt-4 mb-2`}>
          Brainstorming
        </h1>
        <p className={`text-${isDarkMode ? 'gray-300' : 'gray-600'} mb-6 max-w-md`}>
          Start a new conversation to brainstorm ideas. 
          {!isMobile && " Your chats will appear in the sidebar."}
        </p>
        
        <div className={`bg-${isDarkMode ? 'gray-800' : 'white'} p-6 rounded-lg shadow-md mb-8 w-full max-w-lg`}>
          <div className={`text-${isDarkMode ? 'amber-300' : 'amber-500'} text-xl mb-4 flex items-center justify-center`}>
            <span className="mr-2">👋</span> Hi there! What can I help you brainstorm today?
          </div>
        </div>
        
        {/* How to use section */}
        <div className={`bg-${isDarkMode ? 'gray-800/50' : 'gray-100'} p-6 rounded-lg mb-4 w-full max-w-lg`}>
          <h3 className={`font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>
            How to use
          </h3>
          <ul className={`space-y-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} list-disc pl-5`}>
            <li>Type your question or idea to get started</li>
            <li>Create projects to organize related chats</li>
            <li>Attach notes to provide context</li>
          </ul>
        </div>
      </div>
      
      {/* Input form */}
      <form 
        onSubmit={handleSubmit} 
        className={`mt-auto w-full max-w-lg mb-${isMobile ? '16' : '4'}`}
      >
        <div className={`flex items-center border ${isDarkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-300 bg-white'} rounded-2xl px-4 py-2`}>
          <input
            type="text"
            placeholder="Type your message here..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className={`flex-1 py-2 px-0 bg-transparent focus:outline-none ${
              isDarkMode ? 'text-white placeholder-gray-400' : 'text-gray-900 placeholder-gray-500'
            }`}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className={`ml-2 ${
              isDarkMode
                ? 'text-indigo-400 hover:text-indigo-300 disabled:text-gray-500'
                : 'text-indigo-600 hover:text-indigo-700 disabled:text-gray-400'
            } focus:outline-none transition`}
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-6 w-6" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M14 5l7 7m0 0l-7 7m7-7H3" 
              />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmptyChat;
