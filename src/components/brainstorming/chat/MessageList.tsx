
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import { AnimatePresence, motion } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import MessageBubble from './MessageBubble';

interface Message {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
}

const MessageList: React.FC<MessageListProps> = React.memo(({ messages, isLoading }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  // Track if scroll was near bottom before new messages
  const [wasNearBottom, setWasNearBottom] = useState(true);
  
  // Keep track of previously rendered messages to avoid unnecessary re-renders
  const prevMessagesLengthRef = useRef(0);
  
  // Scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: 'smooth',
        block: 'end'
      });
    }
  }, []);
  
  // Scroll to bottom when new messages arrive or when component mounts
  useEffect(() => {
    const hasNewMessages = messages.length > prevMessagesLengthRef.current;
    prevMessagesLengthRef.current = messages.length;
    
    // If there are new messages and we were previously at the bottom, or this is initial load
    if ((hasNewMessages && wasNearBottom) || messages.length <= 2) {
      scrollToBottom();
    }
  }, [messages, wasNearBottom, scrollToBottom]);
  
  // Check the scroll position when scrolling
  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      
      // Consider "near bottom" if within 100px of the bottom
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setWasNearBottom(isNearBottom);
    }
  }, []);

  // Memoize the message list to prevent unnecessary re-renders
  const messageElements = React.useMemo(() => {
    console.log(`[MessageList] Rendering ${messages.length} messages`);
    return messages
      .filter(message => message.role !== 'system') // Skip system messages in the UI
      .map((message, index) => (
        <div
          key={message.id || `${message.role}-${index}`}
          className={`${message.role === 'user' ? 'flex justify-end' : 'flex justify-start'} mb-4`}
        >
          <MessageBubble 
            content={message.content}
            role={message.role}
            isLast={index === messages.length - 1}
          />
        </div>
      ));
  }, [messages]);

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
        <AnimatePresence initial={false}>
          {messageElements}
        </AnimatePresence>
        
        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className={`px-4 py-3 rounded-2xl shadow ${
              isDarkMode
                ? 'bg-gray-800 text-gray-100'
                : 'bg-white text-gray-800 border border-gray-200'
            }`}>
              <div className="flex space-x-2">
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
});

MessageList.displayName = 'MessageList';

export default MessageList;
