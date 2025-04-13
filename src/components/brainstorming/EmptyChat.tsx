import React, { useState } from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import { motion } from 'framer-motion';
import ChatInput from './ChatInput';
import { Loader2 } from 'lucide-react';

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
  onToggleSidebar
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Handle message submission with immediate feedback
  const handleSendMessage = async (message: string) => {
    if (isLoading || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      await onSendMessage(message);
    } finally {
      // We'll keep this true since we're navigating away
      // setIsSubmitting(false);
    }
  };

  return (
    <div className="relative h-full flex flex-col justify-between overflow-hidden">
      {/* Empty state content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-md mx-auto"
        >
          <div className={`p-8 rounded-2xl ${isDarkMode ? 'bg-gray-800 shadow-lg' : 'bg-white shadow-md'}`}>
            <h2 className={`text-2xl font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
              Welcome to Brainstorming
            </h2>
            <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Type a message below to start a new chat. AI will help you develop your ideas and structure your thoughts.
            </p>
            
            <div className="space-y-3">
              <div className={`flex items-start p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <div className={`text-sm text-left ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  "Help me structure an essay about climate change solutions"
                </div>
              </div>
              <div className={`flex items-start p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <div className={`text-sm text-left ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  "I need to brainstorm marketing strategies for my new business"
                </div>
              </div>
              <div className={`flex items-start p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <div className={`text-sm text-left ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  "Let's generate a list of product features for my app idea"
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Input box at the bottom */}
      <div className="w-full mt-auto">
        {isSubmitting ? (
          <div className={`p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'} border-t flex justify-center items-center`}>
            <Loader2 className="h-6 w-6 animate-spin text-indigo-500 mr-2" />
            <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Creating your brainstorming session...
            </span>
          </div>
        ) : (
          <ChatInput 
            onSendMessage={handleSendMessage}
            isLoading={isLoading} 
            attachedNotesCount={0}
            onToggleSidebar={onToggleSidebar}
          />
        )}
      </div>
    </div>
  );
};

export default EmptyChat;
