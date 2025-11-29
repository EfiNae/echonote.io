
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

  // Keep track of previously rendered messages to avoid unnecessary re-renders
  const prevMessagesLengthRef = useRef(0);

  // Track if we're currently auto-scrolling to prevent interference
  const isAutoScrollingRef = useRef(false);

  // ✅ OPTIMIZATION: Use instant scroll during streaming, smooth after completion
  const scrollToBottom = useCallback((forceSmooth = false) => {
    if (messagesEndRef.current && !userHasScrolledUp) {
      isAutoScrollingRef.current = true;

      // Use instant scroll during streaming for better performance
      // Switch to smooth scroll after streaming completes for better UX
      const behavior = (streamingState?.isStreaming && !forceSmooth)
        ? 'instant' as ScrollBehavior
        : 'smooth' as ScrollBehavior;

      messagesEndRef.current.scrollIntoView({
        behavior,
        block: 'end'
      });

      // Reset flag after animation completes (or immediately for instant scroll)
      setTimeout(() => {
        isAutoScrollingRef.current = false;
      }, behavior === 'smooth' ? 300 : 0);
    }
  }, [userHasScrolledUp, streamingState?.isStreaming]);

  // Scroll to bottom when new messages arrive or when component mounts
  useEffect(() => {
    const hasNewMessages = messages.length > prevMessagesLengthRef.current;
    prevMessagesLengthRef.current = messages.length;

    // Only auto-scroll if user hasn't manually scrolled up, or this is initial load
    if ((hasNewMessages && !userHasScrolledUp) || messages.length <= 2) {
      scrollToBottom();
    }
  }, [messages, userHasScrolledUp, scrollToBottom]);

  // Check the scroll position when scrolling
  const handleScroll = useCallback(() => {
    // Ignore scroll events triggered by auto-scroll
    if (isAutoScrollingRef.current) return;

    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

      // Consider "at bottom" if within 50px of the bottom
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;

      // If user scrolls to bottom, allow auto-scroll again
      if (isAtBottom) {
        setUserHasScrolledUp(false);
      } else {
        // User has scrolled away from bottom
        setUserHasScrolledUp(true);
      }
    }
  }, []);

  // Memoize the message list to prevent unnecessary re-renders
  const messageElements = React.useMemo(() => {
    const visibleMessages = messages.filter(message => message.role !== 'system');

    return visibleMessages.map((message, index) => {
      const isLastMessage = index === visibleMessages.length - 1;
      const isLastAssistantMessage = isLastMessage && message.role === 'assistant';

      // Determine if this message is the one being streamed
      const isStreamingMessage = isLastAssistantMessage && streamingState?.isStreaming;

      return (
        <div
          key={message.id || `${message.role}-${index}`}
          className={`${message.role === 'user' ? 'flex justify-end' : 'flex justify-start'} mb-4`}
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
        </div>
      );
    });
  }, [messages, streamingState, onRegenerate]);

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
      <div className="w-full space-y-4 flex-grow pb-16">
        {/* ✅ OPTIMIZATION: Disable AnimatePresence during streaming to prevent Framer Motion re-calculations */}
        {streamingState?.isStreaming ? (
          messageElements
        ) : (
          <AnimatePresence initial={false}>
            {messageElements}
          </AnimatePresence>
        )}

        {/* Loading indicator - show when loading but NOT streaming (streaming has its own UI) */}
        {isLoading && !streamingState?.isStreaming && (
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
