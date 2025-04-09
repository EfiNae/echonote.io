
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

const MessageList: React.FC<MessageListProps> = ({ messages, isLoading }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  // Track if scroll was near bottom before new messages
  const [wasNearBottom, setWasNearBottom] = useState(true);
  // Track the last messages count
  const [lastMessagesCount, setLastMessagesCount] = useState(0);
  
  // Memoize visible messages to prevent unnecessary re-renders
  const visibleMessages = useMemo(() => {
    return messages.filter(msg => msg.role !== 'system');
  }, [messages]);
  
  // Memoize the scroll handler to prevent recreating on every render
  const handleScroll = useCallback(() => {
    const scrollAreaViewport = document.querySelector('.brainstorming-scroll-area [data-radix-scroll-area-viewport]');
    if (scrollAreaViewport) {
      const { scrollTop, scrollHeight, clientHeight } = scrollAreaViewport as HTMLElement;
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
    // Debounce scroll updates to prevent excessive rendering
    const scrollUpdateTimer = setTimeout(() => {
      // If there are new messages and we were previously at the bottom, scroll down
      if (messages.length > lastMessagesCount && wasNearBottom) {
        scrollToBottom();
      }
      
      // On initial load, scroll to bottom
      if (lastMessagesCount === 0 && messages.length > 0) {
        // Use a slight delay to ensure DOM is updated
        setTimeout(scrollToBottom, 100);
      }
      
      // Update the message count
      setLastMessagesCount(messages.length);
    }, 100);
    
    return () => clearTimeout(scrollUpdateTimer);
  }, [messages, lastMessagesCount, wasNearBottom, scrollToBottom]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { 
        staggerChildren: 0.05,
        delayChildren: 0.1
      }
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
          {visibleMessages.map((message, index) => (
            <MessageBubble 
              key={message.id || index}
              content={message.content}
              role={message.role}
              isLast={index === visibleMessages.length - 1}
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
                initial={{ opacity: 0, y: 10 }}
                animate={{ 
                  opacity: 1, 
                  y: 0,
                  transition: { duration: 0.3 }
                }}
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
};

export default React.memo(MessageList);
