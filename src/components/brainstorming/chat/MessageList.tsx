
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

// Simplified streaming state (no reasoning steps)
interface StreamingState {
  isStreaming: boolean;
  isThinking: boolean;
  contentText: string;
}

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  // Optional streaming state for GPT-5 mini reasoning display
  streamingState?: StreamingState;
  onRegenerate?: (messageId: string) => void;
}

const MessageList: React.FC<MessageListProps> = React.memo(({
  messages,
  isLoading,
  streamingState,
  onRegenerate
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const isMobile = useIsMobile();
  
  // Track if user has manually scrolled up (to prevent auto-scroll)
  const [userHasScrolledUp, setUserHasScrolledUp] = useState(false);

  // Track scroll shadows
  const [showTopShadow, setShowTopShadow] = useState(false);
  const [showBottomShadow, setShowBottomShadow] = useState(false);

  // Keep track of previously rendered messages to avoid unnecessary re-renders
  const prevMessagesLengthRef = useRef(0);

  // Track if we're currently auto-scrolling to prevent interference
  const isAutoScrollingRef = useRef(false);

  // Track if user is actively manually scrolling (prevents auto-scroll during manual scroll)
  const isActivelyScrollingRef = useRef(false);

  // Debounce timer for scroll detection (prevents flicker)
  const scrollDebounceRef = useRef<number | null>(null);

  // Scroll to bottom function with instant scroll during streaming
  const scrollToBottom = useCallback((instant = false) => {
    if (messagesEndRef.current && !userHasScrolledUp) {
      isAutoScrollingRef.current = true;
      const behavior = instant ? ('instant' as ScrollBehavior) : ('smooth' as ScrollBehavior);
      messagesEndRef.current.scrollIntoView({
        behavior,
        block: 'end'
      });
      // IMPROVED: Better timing - 100ms for instant, 300ms for smooth (prevents race condition)
      setTimeout(() => {
        isAutoScrollingRef.current = false;
      }, instant ? 100 : 300);
    }
  }, [userHasScrolledUp]);

  // Scroll to bottom when new messages arrive or when component mounts
  useEffect(() => {
    const hasNewMessages = messages.length > prevMessagesLengthRef.current;
    prevMessagesLengthRef.current = messages.length;

    // IMPROVED: Don't auto-scroll if user is actively scrolling (prevents flicker)
    if (isActivelyScrollingRef.current) return;

    // Only auto-scroll if user hasn't manually scrolled up, or this is initial load
    if ((hasNewMessages && !userHasScrolledUp) || messages.length <= 2) {
      // Use instant scroll during streaming for performance, smooth after completion
      const useInstantScroll = streamingState?.isStreaming ?? false;
      scrollToBottom(useInstantScroll);
    }
  }, [messages, userHasScrolledUp, scrollToBottom, streamingState?.isStreaming]);

  // Check the scroll position when scrolling - WITH DEBOUNCING (prevents flicker)
  const handleScroll = useCallback(() => {
    // Ignore scroll events triggered by auto-scroll
    if (isAutoScrollingRef.current) return;

    // Mark as actively scrolling (prevents auto-scroll during manual scroll)
    isActivelyScrollingRef.current = true;

    // Clear existing debounce timer
    if (scrollDebounceRef.current) {
      clearTimeout(scrollDebounceRef.current);
    }

    // Debounce scroll detection by 150ms (only update state after user stops scrolling)
    scrollDebounceRef.current = window.setTimeout(() => {
      // User stopped scrolling
      isActivelyScrollingRef.current = false;

      if (containerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

        // Update scroll shadows
        setShowTopShadow(scrollTop > 20);
        setShowBottomShadow(scrollHeight - scrollTop - clientHeight > 20);

        // IMPROVED: Dynamic threshold (10% of viewport instead of fixed 50px)
        // This works better across different screen sizes
        const dynamicThreshold = clientHeight * 0.1;
        const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
        const isAtBottom = distanceFromBottom < dynamicThreshold;

        // IMPROVED: Only re-enable auto-scroll if within 5% (prevents accidental re-enable)
        // This makes the UX more intentional - user must scroll very close to bottom
        const isNearBottom = distanceFromBottom < clientHeight * 0.05;

        if (isNearBottom || isAtBottom) {
          setUserHasScrolledUp(false);
        } else {
          // User has scrolled away from bottom
          setUserHasScrolledUp(true);
        }
      }
      scrollDebounceRef.current = null;
    }, 150);
  }, []);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (scrollDebounceRef.current) {
        clearTimeout(scrollDebounceRef.current);
      }
    };
  }, []);

  // Memoize the message list to prevent unnecessary re-renders
  const messageElements = React.useMemo(() => {
    const visibleMessages = messages.filter(message => message.role !== 'system');

    return visibleMessages.map((message, index) => {
      const isLastMessage = index === visibleMessages.length - 1;
      const isLastAssistantMessage = isLastMessage && message.role === 'assistant';

      // Determine if this message is the one being streamed
      const isStreamingMessage = isLastAssistantMessage && streamingState?.isStreaming;

      // Staggered animation delay - only for initial page load (first 10 messages)
      // Later messages appear instantly for better UX
      const shouldStagger = index < 10;
      const staggerDelay = shouldStagger ? index * 0.05 : 0;

      return (
        <motion.div
          key={message.id || `${message.role}-${index}`}
          className={`${message.role === 'user' ? 'flex justify-end' : 'flex justify-start'} mb-6`}
          initial={{ opacity: 0, y: 15, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 26,
            mass: 0.8,
            delay: staggerDelay
          }}
        >
          <MessageBubble
            content={isStreamingMessage ? streamingState.contentText : message.content}
            role={message.role}
            isLast={isLastMessage}
            timestamp={message.timestamp}
            onRegenerate={message.role === 'assistant' && onRegenerate
              ? () => onRegenerate(message.id || '')
              : undefined
            }
            // Simplified streaming props (no reasoning steps)
            isStreaming={isStreamingMessage}
            isThinking={isStreamingMessage ? streamingState.isThinking : false}
          />
        </motion.div>
      );
    });
  }, [messages, streamingState, onRegenerate]);

  return (
    <div
      ref={containerRef}
      className="flex-1 p-4 md:p-6 bg-background relative"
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
      <div className="w-full flex-grow pb-16">
        {/* Disable AnimatePresence during streaming to prevent Framer Motion infinite loop bug */}
        {streamingState?.isStreaming ? (
          messageElements
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            {messageElements}
          </AnimatePresence>
        )}

        {/* Refined loading indicator */}
        {isLoading && !streamingState?.isStreaming && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start mb-6"
          >
            <div className="px-5 py-4 rounded-2xl bg-card border border-border/50 shadow-sm">
              <div className="flex items-center gap-2">
                <motion.div
                  className="w-2 h-2 rounded-full bg-primary"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.4, delay: 0 }}
                />
                <motion.div
                  className="w-2 h-2 rounded-full bg-primary"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.4, delay: 0.2 }}
                />
                <motion.div
                  className="w-2 h-2 rounded-full bg-primary"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.4, delay: 0.4 }}
                />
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
