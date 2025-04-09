
import React, { useRef, useEffect, useState } from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import ReactMarkdown from 'react-markdown';
import { useIsMobile } from '@/hooks/use-mobile';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
}

const MessageList: React.FC<MessageListProps> = ({ messages, isLoading }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  // Track if scroll was near bottom before new messages
  const [wasNearBottom, setWasNearBottom] = useState(true);
  // Track the last messages count
  const [lastMessagesCount, setLastMessagesCount] = useState(0);
  
  // Scroll to bottom when new messages arrive or when component mounts
  useEffect(() => {
    // If there are new messages and we were previously at the bottom
    if (messages.length > lastMessagesCount && wasNearBottom) {
      scrollToBottom();
    }
    
    // On initial load, scroll to bottom
    if (lastMessagesCount === 0 && messages.length > 0) {
      // Use a slight delay to ensure DOM is updated
      setTimeout(() => scrollToBottom(), 100);
    }
    
    // Update the message count
    setLastMessagesCount(messages.length);
  }, [messages, lastMessagesCount, wasNearBottom]);
  
  // Function to scroll to the bottom of messages
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: 'smooth',
        block: 'end'
      });
    }
  };
  
  // Check the scroll position when scrolling
  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      
      // Consider "near bottom" if within 100px of the bottom
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setWasNearBottom(isNearBottom);
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`flex-1 p-4 md:p-6 ${isDarkMode ? 'bg-[#0f172a]' : 'bg-gray-50'}`}
      onScroll={handleScroll}
      style={{ 
        overflow: 'auto', 
        WebkitOverflowScrolling: 'touch',
        height: '100%',
        minHeight: '100%', 
        display: 'flex',
        flexDirection: 'column',
        overscrollBehavior: 'contain'
      }}
    >
      <div className={`mx-auto space-y-4 ${isMobile ? 'w-full' : 'max-w-4xl'} flex-grow pb-16`}>
        {messages.map((message, index) => {
          // Skip system messages in the UI (they're for context only)
          if (message.role === 'system') return null;
          
          return (
            <div
              key={index}
              className={`${message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}`}
            >
              <div 
                className={`${isMobile ? 'max-w-[90%]' : 'max-w-[80%]'} px-4 py-3 rounded-2xl shadow ${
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
                } max-w-none ${isMobile ? 'prose-sm' : ''}`}>
                  <ReactMarkdown>
                    {message.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          );
        })}
        
        {isLoading && (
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
