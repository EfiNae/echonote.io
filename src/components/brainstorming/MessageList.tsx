
import React, { useRef, useEffect, useState } from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  isStreaming?: boolean;
  streamedResponse?: string;
}

const MessageList: React.FC<MessageListProps> = ({ 
  messages, 
  isLoading, 
  isStreaming = false,
  streamedResponse = ''
}) => {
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
  }, [messages, streamedResponse]);

  // Scroll to bottom only on new messages or initial load and if previously at bottom
  useEffect(() => {
    // If there are new messages and user was at the bottom before
    if ((messages.length > lastMessagesCount || isStreaming) && wasNearBottom && !userIsScrolling) {
      scrollToBottom();
    }
    
    // Update the last messages count
    setLastMessagesCount(messages.length);
  }, [messages, lastMessagesCount, userIsScrolling, wasNearBottom, isStreaming, streamedResponse]);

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
      className={`flex-1 overflow-y-auto p-4 md:p-6 ${isDarkMode ? 'bg-[#0f172a]' : 'bg-gray-50'}`}
      onScroll={handleScroll}
    >
      <div className="max-w-4xl mx-auto space-y-4">
        {messages.map((message, index) => {
          // Skip system messages in the UI (they're for context only)
          if (message.role === 'system') return null;
          
          return (
            <div
              key={index}
              className={`${message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}`}
            >
              <div 
                className={`max-w-[80%] px-4 py-3 rounded-2xl shadow ${
                  message.role === 'user' 
                    ? 'bg-indigo-500 text-white'
                    : isDarkMode
                      ? 'bg-gray-800 text-gray-100'
                      : 'bg-white text-gray-800 border border-gray-200'
                }`}
              >
                <div className={`prose ${
                  message.role === 'user' 
                    ? 'prose-invert' 
                    : isDarkMode 
                      ? 'prose-invert' 
                      : 'prose'
                } max-w-none`}>
                  <ReactMarkdown>
                    {message.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          );
        })}
        
        {/* Show streaming response */}
        {isStreaming && streamedResponse && (
          <div className="flex justify-start">
            <div className={`max-w-[80%] px-4 py-3 rounded-2xl shadow ${
              isDarkMode
                ? 'bg-gray-800 text-gray-100'
                : 'bg-white text-gray-800 border border-gray-200'
            }`}>
              <div className={`prose ${isDarkMode ? 'prose-invert' : 'prose'} max-w-none`}>
                <ReactMarkdown>
                  {streamedResponse}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        )}
        
        {/* Show loading indicator */}
        {isLoading && !isStreaming && (
          <div className="flex justify-start">
            <div className={`px-4 py-3 rounded-2xl shadow ${
              isDarkMode
                ? 'bg-gray-800 text-gray-100'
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
