
import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { useTheme } from "@/contexts/ThemeContext";
import { motion } from 'framer-motion';
import { useIsMobile } from '@/hooks/use-mobile';
import MessageBubble from './MessageBubble';
import { ChatMessage } from '@/hooks/chat/types';
import { ScrollArea } from "@/components/ui/scroll-area";
import { debounce } from 'lodash';

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

const MessageList: React.FC<MessageListProps> = React.memo(({ messages, isLoading }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  // Track if scroll was near bottom before new messages
  const [wasNearBottom, setWasNearBottom] = useState(true);
  // Track the last messages count
  const [lastMessagesCount, setLastMessagesCount] = useState(0);
  
  // Function to scroll to the bottom of messages
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current && viewportRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: 'smooth',
        block: 'end'
      });
    }
  }, []);
  
  // Debounced check of scroll position to avoid too many state updates
  const handleScroll = useMemo(() => 
    debounce(() => {
      if (viewportRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = viewportRef.current;
        
        // Consider "near bottom" if within 100px of the bottom
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
        setWasNearBottom(isNearBottom);
      }
    }, 100),
  []);

  // Scroll to bottom when new messages arrive or when component mounts
  useEffect(() => {
    // If there are new messages and we were previously at the bottom
    if (messages.length > lastMessagesCount && wasNearBottom) {
      // Use setTimeout to ensure DOM is updated
      setTimeout(scrollToBottom, 100);
    }
    
    // On initial load, scroll to bottom
    if (lastMessagesCount === 0 && messages.length > 0) {
      // Use a slight delay to ensure DOM is updated
      setTimeout(scrollToBottom, 100);
    }
    
    // Update the message count
    setLastMessagesCount(messages.length);
  }, [messages.length, lastMessagesCount, wasNearBottom, scrollToBottom]);

  // Prevent unnecessary re-renders by memoizing the message bubbles
  const visibleMessages = useMemo(() => {
    return messages.filter(msg => msg.role !== 'system');
  }, [messages]);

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
        className={`flex-1 p-4 md:p-6 brainstorming-scroll-area`}
        onScroll={handleScroll}
        ref={viewportRef}
      >
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className={`mx-auto space-y-4 ${isMobile ? 'w-full' : 'max-w-4xl'} flex-grow pb-16`}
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
});

MessageList.displayName = 'MessageList';

export default MessageList;
