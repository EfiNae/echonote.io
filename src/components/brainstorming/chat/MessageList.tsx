
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import { motion } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import MessageBubble from './MessageBubble';
import { ChatMessage } from '@/hooks/chat/types';
import { ScrollArea } from "@/components/ui/scroll-area";

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

const MessageList: React.FC<MessageListProps> = React.memo(({ messages, isLoading }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  // Track if scroll was near bottom before new messages
  const [wasNearBottom, setWasNearBottom] = useState(true);
  
  // Track the last messages count with a ref to avoid re-renders
  const lastMessagesCountRef = useRef(0);
  
  // Memoize visible messages to prevent unnecessary re-renders
  const visibleMessages = useMemo(() => {
    return messages.filter(msg => msg.role !== 'system');
  }, [messages]);
  
  // Memoize the scroll handler to prevent recreating on every render
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const scrollAreaViewport = e.currentTarget;
    if (scrollAreaViewport) {
      const { scrollTop, scrollHeight, clientHeight } = scrollAreaViewport;
      // Consider "near bottom" if within 100px of the bottom
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setWasNearBottom(isNearBottom);
    }
  }, []);
  
  // Scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: 'smooth',
        block: 'end'
      });
    }
  }, []);
  
  // Handle auto-scrolling when new messages arrive
  useEffect(() => {
    const currentMessagesCount = messages.length;
    
    // Only trigger scroll logic if the messages count has changed
    if (currentMessagesCount !== lastMessagesCountRef.current) {
      // If there are new messages and we were previously at the bottom, scroll down
      if (currentMessagesCount > lastMessagesCountRef.current && wasNearBottom) {
        // Small timeout to ensure DOM is updated
        setTimeout(scrollToBottom, 50);
      }
      
      // On initial load, scroll to bottom
      if (lastMessagesCountRef.current === 0 && currentMessagesCount > 0) {
        // Use a slight delay to ensure DOM is updated
        setTimeout(scrollToBottom, 50);
      }
      
      // Update the message count reference without causing re-render
      lastMessagesCountRef.current = currentMessagesCount;
    }
  }, [messages, wasNearBottom, scrollToBottom]);

  // Simplified container animation
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { duration: 0.2 }
    }
  };

  return (
    <div 
      className={`flex-1 ${isDarkMode ? 'bg-[#0f172a]' : 'bg-gray-50'}`}
      style={{ 
        height: '100%',
        minHeight: '100%', 
        display: 'flex',
        flexDirection: 'column',
        overscrollBehavior: 'contain'
      }}
    >
      <ScrollArea 
        className="flex-1 p-4 md:p-6 brainstorming-scroll-area"
        onScroll={handleScroll}
      >
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className={`mx-auto space-y-4 ${isMobile ? 'w-full' : 'max-w-4xl'} flex-grow pb-16`}
          layout={false}
        >
          {visibleMessages.map((message) => (
            <MessageBubble 
              key={message.id || `msg-${message.role}-${message.content.substring(0, 10)}`}
              content={message.content}
              role={message.role}
            />
          ))}
          
          {isLoading && (
            <div className={`flex ${isDarkMode ? 'justify-start' : 'justify-start'}`}>
              <motion.div 
                className={`px-4 py-3 rounded-2xl shadow ${
                  isDarkMode
                    ? 'bg-gray-800 text-gray-100'
                    : 'bg-white text-gray-800 border border-gray-200'
                }`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex space-x-2 items-center">
                  <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </motion.div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </motion.div>
      </ScrollArea>
    </div>
  );
});

MessageList.displayName = 'MessageList';

export default MessageList;
