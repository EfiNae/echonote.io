
import React, { memo, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from "@/contexts/ThemeContext";
import ReactMarkdown from 'react-markdown';
import { Copy, RefreshCw, Check, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import StreamingText from './StreamingText';
import MarkdownErrorBoundary from './MarkdownErrorBoundary';
import { StreamError } from '@/types/streaming';

// Progress indicator thresholds
const SHOW_PROGRESS_THRESHOLD = 200; // Show progress for responses >200 chars
const LONG_RESPONSE_THRESHOLD = 1000; // Responses >1000 chars are "long"

interface MessageBubbleProps {
  content: string;
  role: 'user' | 'assistant' | 'system';
  isLast?: boolean;
  timestamp?: string;
  onRegenerate?: () => void;
  // Simplified streaming props (no reasoning steps)
  isStreaming?: boolean;
  isThinking?: boolean;
  // NEW: Error handling props
  streamError?: StreamError | null;
  isRetrying?: boolean;
  attemptCount?: number;
  nextRetryDelayMs?: number | null;
  maxRetries?: number;
}

const MessageBubble: React.FC<MessageBubbleProps> = memo(({
  content,
  role,
  isLast = false,
  timestamp,
  onRegenerate,
  // Simplified streaming props
  isStreaming = false,
  isThinking = false,
  // Error handling props
  streamError = null,
  isRetrying = false,
  attemptCount = 0,
  nextRetryDelayMs = null,
  maxRetries = 3,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Skip system messages in the UI (they're for context only)
  if (role === 'system') return null;

  // Format timestamp for display
  const formatTime = (timestamp?: string) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  // Handle copy to clipboard
  const handleCopy = async () => {
    try {
      // Remove markdown formatting for cleaner clipboard text
      const plainText = content.replace(/[#*`_~]/g, '');
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      toast({
        title: "Copied to clipboard",
        description: "Message content has been copied",
      });
    } catch (error) {
      console.error('Failed to copy:', error);
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy message to clipboard",
      });
    }
  };

  // Handle message regeneration
  const handleRegenerate = async () => {
    if (!onRegenerate || isRegenerating) return;

    setIsRegenerating(true);
    try {
      await onRegenerate();
    } finally {
      setIsRegenerating(false);
    }
  };


  // Simplified animation variants - less movement to reduce visual flickering
  const bubbleVariants = {
    hidden: {
      opacity: 0,
      y: 10,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 25,
        mass: 0.8
      }
    }
  };

  // User message with gradient glow effect
  if (role === 'user') {
    return (
      <motion.div
        initial="hidden"
        animate="visible"
        variants={bubbleVariants}
        className="max-w-[72ch] ml-auto relative group"
      >
        <div className="flex flex-col items-end gap-2">
          {/* Timestamp - appears on hover */}
          {timestamp && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              whileHover={{ opacity: 1, y: 0 }}
              className="text-xs font-ui text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-normal"
            >
              {formatTime(timestamp)}
            </motion.div>
          )}

          <div className="relative w-full">
            {/* Glow effect - refined */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 via-primary/60 to-primary/50 rounded-2xl opacity-60 group-hover:opacity-90 blur transition-all duration-normal" />

            {/* Message content */}
            <div className="relative px-6 py-4 rounded-2xl bg-gradient-to-br from-primary via-primary to-primary-hover text-primary-foreground shadow-md shadow-primary/20 group-hover:shadow-lg group-hover:shadow-primary/30 group-hover:-translate-y-0.5 transition-all duration-fast">
              <div className="prose prose-invert max-w-none font-body text-[1.0625rem] leading-relaxed prose-headings:text-primary-foreground prose-headings:font-display prose-p:text-primary-foreground prose-p:my-2 prose-strong:text-primary-foreground prose-li:text-primary-foreground prose-li:my-1">
                <MarkdownErrorBoundary fallbackText={content}>
                  <ReactMarkdown>
                    {content}
                  </ReactMarkdown>
                </MarkdownErrorBoundary>
              </div>
            </div>
          </div>

          {/* Action buttons - appear on hover */}
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-normal"
          >
            {/* Copy button */}
            <button
              onClick={handleCopy}
              className="relative group/btn"
              aria-label="Copy message"
            >
              <div className="absolute -inset-1 bg-gradient-to-r from-primary/15 to-primary/5 rounded-lg opacity-0 group-hover/btn:opacity-100 blur transition-all duration-fast" />
              <div className="relative px-3 py-1.5 rounded-lg bg-card/90 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-fast flex items-center gap-1.5">
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted-foreground group-hover/btn:text-primary transition-colors duration-fast" />
                )}
                <span className="text-xs font-ui text-muted-foreground group-hover/btn:text-foreground transition-colors duration-fast">
                  {copied ? 'Copied' : 'Copy'}
                </span>
              </div>
            </button>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  // Assistant message - disable animations during streaming to prevent flickering

  return (
    <motion.div
      initial={isStreaming ? false : "hidden"}
      animate="visible"
      variants={isStreaming ? undefined : bubbleVariants}
      className="max-w-[72ch] mr-auto relative group"
    >
      <div className="flex flex-col items-start gap-2">
        {/* Timestamp - appears on hover */}
        {timestamp && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            whileHover={{ opacity: 1, y: 0 }}
            className="text-xs font-ui text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-normal"
          >
            {formatTime(timestamp)}
          </motion.div>
        )}

        <div className="relative w-full">
          {/* Subtle gradient border effect - refined */}
          <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/15 via-primary/8 to-primary/15 rounded-2xl opacity-0 group-hover:opacity-100 blur-sm transition-all duration-normal" />

          {/* Message content container */}
          <div className="relative px-6 py-5 rounded-2xl bg-card backdrop-blur-sm border border-border/50 shadow-sm group-hover:shadow-md group-hover:border-border/60 group-hover:-translate-y-0.5 transition-all duration-fast">
            {/* Accent element - subtle vertical stripe */}
            <div className="absolute left-0 top-5 bottom-5 w-1 rounded-r-full bg-gradient-to-b from-primary/50 to-primary/20" />

            <div className="pl-3">
              {/* ARIA live region for screen readers - announces streaming status */}
              <div
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="sr-only"
              >
                {isStreaming && isThinking && "AI is thinking"}
                {isStreaming && !isThinking && content && `AI is responding: ${content.substring(0, 100)}`}
                {!isStreaming && content && "AI response complete"}
              </div>

              {/* Animated Thinking Indicator with pulsing ellipsis */}
              {isThinking && isStreaming && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="mb-3 pb-3 border-b border-border/30"
                >
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-ui flex items-center gap-0.5">
                      Thinking
                      <motion.span
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                      >
                        .
                      </motion.span>
                      <motion.span
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
                      >
                        .
                      </motion.span>
                      <motion.span
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }}
                      >
                        .
                      </motion.span>
                    </span>
                  </div>
                </motion.div>
              )}

              {/* Message Content */}
              <div
                className={`prose ${
                  isDarkMode ? 'prose-invert' : 'prose-gray'
                } max-w-none font-body text-[1.0625rem] leading-[1.7] prose-headings:font-display prose-headings:font-semibold prose-headings:tracking-tight prose-p:my-3 prose-p:leading-[1.7] prose-li:leading-[1.7] prose-li:my-1 prose-code:font-mono prose-pre:font-mono`}
                aria-label={isStreaming ? "AI response in progress" : "AI response"}
              >
                {isStreaming ? (
                  <StreamingText
                    text={content}
                    isStreaming={isStreaming}
                    showCursor={isStreaming && !isThinking}
                  />
                ) : (
                  <MarkdownErrorBoundary fallbackText={content}>
                    <ReactMarkdown>
                      {content}
                    </ReactMarkdown>
                  </MarkdownErrorBoundary>
                )}
              </div>

              {/* Progress indicator for long responses */}
              {isStreaming && !isThinking && content.length > SHOW_PROGRESS_THRESHOLD && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="mt-4 pt-3 border-t border-border/20"
                >
                  <div className="flex items-center gap-3">
                    {/* Character count */}
                    <span className="text-xs text-muted-foreground/80 font-mono">
                      {content.length.toLocaleString()} characters
                    </span>

                    {/* Visual progress bar for very long responses */}
                    {content.length > LONG_RESPONSE_THRESHOLD && (
                      <div className="flex-1 h-1.5 rounded-full bg-muted/40 overflow-hidden">
                        <motion.div
                          className="h-full bg-gradient-to-r from-primary/50 to-primary rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min((content.length / 10000) * 100, 100)}%` }}
                          transition={{ duration: 0.3, ease: "easeOut" }}
                        />
                      </div>
                    )}

                    {/* Streaming indicator pulse */}
                    <motion.div
                      className="w-2 h-2 rounded-full bg-primary shadow-glow-sm"
                      animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1, 0.9] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                      aria-hidden="true"
                    />
                  </div>
                </motion.div>
              )}

              {/* NEW: Inline error message for failed streams */}
              {streamError && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-grow">
                      <p className="text-sm text-red-900 dark:text-red-100 font-medium">
                        {streamError.type === 'network' && 'Connection lost'}
                        {streamError.type === 'timeout' && 'Request timed out'}
                        {streamError.type === 'server' && 'Server error'}
                        {streamError.type === 'unknown' && 'An error occurred'}
                      </p>
                      <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                        {streamError.message}
                      </p>
                    </div>
                  </div>

                  {/* Show reconnection status inline */}
                  {isRetrying && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-blue-700 dark:text-blue-300">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>
                        Reconnecting... (Attempt {attemptCount}/{maxRetries})
                        {nextRetryDelayMs && ` - Retrying in ${Math.ceil(nextRetryDelayMs / 1000)}s`}
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons - appear on hover (hidden during streaming) */}
        {!isStreaming && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-normal"
          >
            {/* Copy button */}
            <button
              onClick={handleCopy}
              className="relative group/btn"
              aria-label="Copy message"
            >
              <div className="absolute -inset-1 bg-gradient-to-r from-primary/15 to-primary/5 rounded-lg opacity-0 group-hover/btn:opacity-100 blur transition-all duration-fast" />
              <div className="relative px-3 py-1.5 rounded-lg bg-card/90 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-fast flex items-center gap-1.5">
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted-foreground group-hover/btn:text-primary transition-colors duration-fast" />
                )}
                <span className="text-xs font-ui text-muted-foreground group-hover/btn:text-foreground transition-colors duration-fast">
                  {copied ? 'Copied' : 'Copy'}
                </span>
              </div>
            </button>

            {/* Regenerate button - only for assistant messages */}
            {onRegenerate && (
              <button
                onClick={handleRegenerate}
                disabled={isRegenerating}
                className="relative group/btn"
                aria-label="Regenerate response"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/15 to-primary/5 rounded-lg opacity-0 group-hover/btn:opacity-100 blur transition-all duration-fast" />
                <div className="relative px-3 py-1.5 rounded-lg bg-card/90 backdrop-blur-sm border border-border/50 hover:border-primary/30 transition-all duration-fast flex items-center gap-1.5">
                  <RefreshCw className={`h-3.5 w-3.5 text-muted-foreground group-hover/btn:text-primary transition-colors duration-fast ${
                    isRegenerating ? 'animate-spin' : ''
                  }`} />
                  <span className="text-xs font-ui text-muted-foreground group-hover/btn:text-foreground transition-colors duration-fast">
                    {isRegenerating ? 'Regenerating...' : 'Regenerate'}
                  </span>
                </div>
              </button>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble;
