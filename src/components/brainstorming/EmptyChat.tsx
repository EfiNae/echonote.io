
import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowUp, Sparkles } from "lucide-react";
import { useIsMobile } from '@/hooks/use-mobile';

interface EmptyChatProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  setInputValue: (value: string) => void;
  inputValue: string;
  onToggleSidebar?: () => void;
}

const EmptyChat = ({ 
  onSendMessage, 
  isLoading, 
  setInputValue, 
  inputValue,
  onToggleSidebar
}: EmptyChatProps) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const suggestions = [
    "Brainstorm ideas for a new product that solves a common problem.",
    "Help me outline a presentation about emerging technologies.",
    "Create a step-by-step plan for implementing a new business strategy.",
    "Generate five creative marketing ideas for a small business.",
    "I need to organize my thoughts about a project I'm working on.",
    "Draft an outline for a research paper about artificial intelligence.",
  ];

  useEffect(() => {
    // Focus textarea on component mount
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  const handleSendMessage = () => {
    if (inputValue.trim() && !isLoading) {
      onSendMessage(inputValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputValue(suggestion);
    // Focus the textarea after clicking a suggestion
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // Auto-resize textarea as user types
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [inputValue]);

  return (
    <div className="flex-1 flex flex-col h-full">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`flex-1 flex flex-col justify-center items-center ${
          isDarkMode ? 'text-white' : 'text-gray-800'
        } p-4 md:p-8`}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className={`mb-6 p-2 rounded-full ${
            isDarkMode ? 'bg-gray-800' : 'bg-gray-100'
          }`}
        >
          <Sparkles className={`h-8 w-8 ${
            isDarkMode ? 'text-indigo-400' : 'text-indigo-600'
          }`} />
        </motion.div>
        
        <motion.h1
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.3 }}
          className="text-2xl font-bold mb-2 text-center"
        >
          AI Brainstorming Assistant
        </motion.h1>
        
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.3 }}
          className={`text-center max-w-md mb-8 ${
            isDarkMode ? 'text-gray-300' : 'text-gray-600'
          }`}
        >
          Start a conversation to organize your thoughts, develop ideas, or solve problems with AI assistance.
        </motion.p>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.3 }}
          className="w-full max-w-2xl"
        >
          <div className={`mb-4 w-full rounded-xl border ${
            isDarkMode 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-300'
          } px-4 py-3 shadow-sm focus-within:ring-0 focus-within:ring-offset-0`}>
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="What would you like to brainstorm about?"
              className={`min-h-[60px] border-0 focus-visible:ring-0 focus-visible:ring-offset-0 resize-none w-full ${
                isDarkMode 
                  ? 'bg-transparent text-white placeholder-gray-400' 
                  : 'bg-transparent text-gray-900 placeholder-gray-500'
              }`}
              disabled={isLoading}
            />
            
            <div className="flex justify-between items-center mt-3">
              <p className={`text-xs ${
                isDarkMode ? 'text-gray-400' : 'text-gray-500'
              }`}>
                Press Enter to send
              </p>
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                className={isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-indigo-600 hover:bg-indigo-700'}
                size="sm"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    <span>Thinking...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <span>Send</span>
                    <ArrowUp className="h-4 w-4" />
                  </div>
                )}
              </Button>
            </div>
          </div>

          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.3 }}
          >
            <h3 className={`text-sm font-medium mb-3 ${
              isDarkMode ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Try an example:
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 overflow-hidden">
              {suggestions.map((suggestion, index) => (
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.6 + (index * 0.1), duration: 0.3 }}
                  key={index}
                  className="w-full"
                >
                  <Button
                    variant="outline"
                    className={`w-full justify-start text-left h-auto py-2 px-3 text-sm normal-case font-normal truncate ${
                      isDarkMode 
                        ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200' 
                        : 'bg-white hover:bg-gray-50 text-gray-700'
                    }`}
                    onClick={() => handleSuggestionClick(suggestion)}
                  >
                    <span className="truncate">{suggestion}</span>
                  </Button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default EmptyChat;
