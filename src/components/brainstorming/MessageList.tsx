
import React, { useRef, useEffect, useState } from 'react';
import { useTheme } from "@/contexts/ThemeContext";

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  isStreaming?: boolean;
  isError?: boolean;
}

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
}

const MessageList: React.FC<MessageListProps> = ({ messages, isLoading }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  // Track if user is manually scrolling
  const [userIsScrolling, setUserIsScrolling] = useState(false);
  // Track the last messages count to know when new messages arrive
  const [lastMessagesCount, setLastMessagesCount] = useState(0);
  // Track if scroll was near bottom before new messages
  const [wasNearBottom, setWasNearBottom] = useState(true);

  // Check if scroll is near bottom before messages update
  useEffect(() => {
    if (scrollAreaRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
      // Consider "near bottom" if within 100px of the bottom
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setWasNearBottom(isNearBottom);
    }
  }, [messages]);

  // Scroll to bottom on new messages, content updates during streaming, or initial load
  useEffect(() => {
    // Check if there are streaming messages
    const hasStreamingMessage = messages.some(msg => msg.isStreaming);
    
    // Scroll if:
    // 1. There are new messages and user was at the bottom before, or
    // 2. There is active streaming, or
    // 3. User is not manually scrolling
    if ((messages.length > lastMessagesCount && wasNearBottom) || 
        hasStreamingMessage || 
        !userIsScrolling) {
      scrollToBottom();
    }
    
    // Update the last messages count
    setLastMessagesCount(messages.length);
  }, [messages, lastMessagesCount, userIsScrolling, wasNearBottom]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Handle scroll events to detect user scrolling
  const handleScroll = () => {
    if (scrollAreaRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      
      // If user scrolls away from bottom, mark as scrolling
      if (!isNearBottom) {
        setUserIsScrolling(true);
      } else {
        // If user scrolls back to bottom, they're not manually viewing history anymore
        setUserIsScrolling(false);
      }
    }
  };

  return (
    <div 
      ref={scrollAreaRef}
      className={`flex-1 overflow-y-auto p-4 md:p-6 ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`}
      onScroll={handleScroll}
    >
      <div className="max-w-4xl mx-auto">
        {messages.map((message, index) => {
          // Skip system messages in the UI (they're for context only)
          if (message.role === 'system') return null;
          
          // If message is empty or only whitespace, don't render it
          if (!message.content?.trim() && !message.isStreaming) return null;
          
          return (
            <div
              key={index}
              className={`mb-6 ${message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}`}
            >
              <div 
                className={`max-w-[85%] rounded-lg p-4 ${
                  message.role === 'user' 
                    ? isDarkMode
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-500 text-white'
                    : isDarkMode
                      ? `bg-[#242C3D] text-gray-100 ${message.isError ? 'border border-red-500' : ''}`
                      : `bg-white text-gray-800 border ${message.isError ? 'border-red-500' : 'border-gray-200'}`
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
                
                {/* Typing indicator for streaming messages */}
                {message.isStreaming && (
                  <div className="h-4 pt-2">
                    <div className="flex space-x-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                )}
                
                {/* Retry button for error messages */}
                {message.isError && (
                  <div className="mt-2 text-sm">
                    <span className="text-red-500 dark:text-red-400">
                      The response was interrupted. Please try again.
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        
        {isLoading && !messages.some(msg => msg.isStreaming) && (
          <div className="flex justify-start mb-6">
            <div className={`rounded-lg p-4 ${
              isDarkMode
                ? 'bg-[#242C3D] text-gray-100'
                : 'bg-white text-gray-800 border border-gray-200'
            }`}>
              <div className="flex space-x-2">
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
};

export default MessageList;
