import React, { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import MarkdownErrorBoundary from './MarkdownErrorBoundary';

interface StreamingTextProps {
  text: string;
  isStreaming?: boolean;
  showCursor?: boolean;
  className?: string;
  renderMarkdown?: boolean;
}

/**
 * StreamingText - Displays text that is being streamed from the server with real-time markdown rendering.
 *
 * IMPORTANT: This component does NOT add any typewriter animation.
 * The text is already streaming from the server in real-time via SSE,
 * so we just display whatever text we receive directly with markdown formatting.
 *
 * Markdown is rendered during streaming for better UX, showing formatted text in real-time.
 * Performance is maintained through aggressive batching (updates every ~20 chars instead of every char).
 *
 * OPTIMIZED: Custom memo comparison batches updates to balance real-time feel with performance.
 */
const StreamingText: React.FC<StreamingTextProps> = memo(({
  text,
  isStreaming = false,
  showCursor = true,
  className,
  renderMarkdown = true,
}) => {
  // Determine if we should show cursor
  const shouldShowCursor = showCursor && isStreaming;

  // Respect user's reduced motion preference
  const prefersReducedMotion = usePrefersReducedMotion();

  /**
   * Memoized markdown rendering - only re-parse when text changes
   * Prevents expensive markdown parsing on every render
   * Key optimization: ReactMarkdown is CPU-intensive, so we memoize it
   * Wrapped in error boundary to handle malformed markdown gracefully
   */
  const markdownContent = useMemo(() => {
    if (!renderMarkdown) return null;

    return (
      <MarkdownErrorBoundary fallbackText={text}>
        <ReactMarkdown>{text}</ReactMarkdown>
      </MarkdownErrorBoundary>
    );
  }, [text, renderMarkdown]);

  return (
    <div className={cn('streaming-text relative', className)}>
      {/* Always render markdown for consistent formatting */}
      {renderMarkdown ? (
        <div className="prose prose-sm dark:prose-invert max-w-none">
          {markdownContent}
        </div>
      ) : (
        // Plain text mode (no markdown)
        <span className="whitespace-pre-wrap">{text}</span>
      )}

      {/* Refined cursor animation with smooth fade and subtle glow */}
      <AnimatePresence>
        {shouldShowCursor && (
          <motion.span
            className="inline-flex items-center ml-1"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{
              opacity: prefersReducedMotion ? 1 : [1, 0.3, 1],
              scale: prefersReducedMotion ? 1 : [1, 0.95, 1]
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{
              repeat: prefersReducedMotion ? 0 : Infinity,
              duration: prefersReducedMotion ? 0 : 1.2,
              ease: "easeInOut"
            }}
            aria-hidden="true"
          >
            <span className="inline-block w-[2px] h-[1.2em] bg-primary rounded-full shadow-glow-sm" />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom memo comparison function for aggressive optimization

  // Always re-render if streaming state changes
  if (prevProps.isStreaming !== nextProps.isStreaming) return false;

  // Check other props for changes first (most likely to differ)
  if (prevProps.className !== nextProps.className) return false;
  if (prevProps.showCursor !== nextProps.showCursor) return false;
  if (prevProps.renderMarkdown !== nextProps.renderMarkdown) return false;

  // During streaming with markdown: batch updates more aggressively to reduce re-renders
  // Skip re-render if text change is small (<20 chars) to balance performance vs. real-time feel
  if (nextProps.isStreaming && nextProps.renderMarkdown) {
    const textLengthDiff = Math.abs(nextProps.text.length - prevProps.text.length);
    if (textLengthDiff < 20) {
      return true; // Skip re-render (props considered "equal")
    }
  }

  // If text hasn't changed, skip re-render
  if (prevProps.text === nextProps.text) return true;

  // Re-render for all other cases
  return false;
});

StreamingText.displayName = 'StreamingText';

export default StreamingText;
