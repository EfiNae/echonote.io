
import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import ReactMarkdown from 'react-markdown';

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
    <div className={`flex flex-col h-full w-full px-4 pb-6 pt-8 relative ${isDarkMode ? 'bg-[#0f172a] text-white' : 'bg-white text-gray-900'}`}>
      
      {/* Centered AI Message Bubble */}
      <div className="flex flex-col items-center justify-center flex-1">
        <div className="max-w-xl w-full text-center mb-6">
          <h1 className="text-2xl font-bold mb-2">Brainstorming</h1>
          <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Start a new conversation to brainstorm ideas. Your chats will appear in the sidebar.
          </p>
        </div>

        <div className="w-full max-w-xl">
          <div className={`${isDarkMode ? 'bg-gray-800 text-gray-100' : 'bg-gray-100 text-gray-800'} p-4 rounded-xl shadow text-left prose ${isDarkMode ? 'prose-invert' : ''} max-w-none`}>
            <ReactMarkdown>
              👋 Hi there! What can I help you brainstorm today?
            </ReactMarkdown>
          </div>
        </div>
      </div>

      {/* Bottom Input Bar */}
      <div className={`w-full max-w-3xl mx-auto sticky bottom-4`}>
        <form onSubmit={handleSubmit} className="flex items-center">
          <div className={`w-full flex items-center border ${isDarkMode ? 'border-gray-700 bg-[#1e293b]' : 'border-gray-300 bg-white'} rounded-2xl px-4 py-2 shadow-sm`}>
            <input
              type="text"
              placeholder="Type your message here..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleEnterKeyPress}
              className={`flex-1 outline-none bg-transparent text-base ${isDarkMode ? 'text-white placeholder-gray-400' : 'text-gray-900 placeholder-gray-400'}`}
              disabled={isLoading}
            />
            <button 
              type="submit" 
              className={`ml-2 ${!inputValue.trim() || isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${isDarkMode ? 'text-gray-300 hover:text-indigo-400' : 'text-gray-600 hover:text-indigo-500'} transition`}
              disabled={!inputValue.trim() || isLoading}
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" />
              ) : (
                <ArrowRight className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </div>

      {/* How to Use & Ideas (Optional Positioning Below) */}
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
        <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} rounded-lg p-4 shadow`}>
          <h2 className={`font-semibold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>How to use</h2>
          <ul className={`list-disc pl-4 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            <li>Type your question or idea to get started</li>
            <li>Create projects to organize related chats</li>
            <li>Attach notes to provide context</li>
          </ul>
        </div>
        <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} rounded-lg p-4 shadow`}>
          <h2 className={`font-semibold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>Ideas to try</h2>
          <ul className={`list-disc pl-4 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            <li>Outline a new project or paper</li>
            <li>Explore different perspectives on a topic</li>
            <li>Get feedback on your ideas</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default EmptyChat;
