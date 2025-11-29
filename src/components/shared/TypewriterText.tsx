import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface TypewriterTextProps {
  /** The text to display with typewriter effect */
  text: string;
  /** Characters per second (default: 40) */
  speed?: number;
  /** Initial delay in milliseconds before typing starts (default: 0) */
  delay?: number;
  /** Show blinking cursor during typing (default: true) */
  showCursor?: boolean;
  /** Callback when typing animation completes */
  onComplete?: () => void;
  /** Additional CSS classes */
  className?: string;
  /** Cursor character (default: block cursor) */
  cursorChar?: string;
  /** If true, respects prefers-reduced-motion and shows text instantly */
  respectReducedMotion?: boolean;
}

/**
 * TypewriterText - A typewriter animation component built with Framer Motion
 *
 * Use this for static content like onboarding, landing pages, and empty states.
 * For real-time AI streaming, use StreamingText instead.
 *
 * @example
 * <TypewriterText
 *   text="Welcome to EchoNote"
 *   speed={50}
 *   onComplete={() => console.log('Done!')}
 * />
 */
export function TypewriterText({
  text,
  speed = 40,
  delay = 0,
  showCursor = true,
  onComplete,
  className,
  cursorChar,
  respectReducedMotion = true,
}: TypewriterTextProps) {
  const [isComplete, setIsComplete] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const count = useMotionValue(0);
  const displayText = useTransform(count, (latest) =>
    text.slice(0, Math.round(latest))
  );

  // Check for reduced motion preference
  useEffect(() => {
    if (!respectReducedMotion) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [respectReducedMotion]);

  // Handle instant display for reduced motion
  useEffect(() => {
    if (prefersReducedMotion) {
      count.set(text.length);
      setIsComplete(true);
      onComplete?.();
    }
  }, [prefersReducedMotion, text.length, count, onComplete]);

  // Run the typing animation
  useEffect(() => {
    if (prefersReducedMotion) return;

    const duration = text.length / speed;

    const timeout = setTimeout(() => {
      const controls = animate(count, text.length, {
        type: 'tween',
        duration,
        ease: 'linear',
        onComplete: () => {
          setIsComplete(true);
          onComplete?.();
        },
      });

      return () => controls.stop();
    }, delay);

    return () => clearTimeout(timeout);
  }, [text, speed, delay, count, onComplete, prefersReducedMotion]);

  // Reset when text changes
  useEffect(() => {
    if (!prefersReducedMotion) {
      count.set(0);
      setIsComplete(false);
    }
  }, [text, count, prefersReducedMotion]);

  return (
    <span
      className={cn('relative', className)}
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      <motion.span>{displayText}</motion.span>
      {showCursor && !isComplete && (
        <motion.span
          className="inline-block w-0.5 h-[1.2em] bg-current ml-0.5 align-middle"
          animate={{ opacity: [1, 0] }}
          transition={{
            repeat: Infinity,
            repeatType: 'reverse',
            duration: 0.5,
            ease: 'easeInOut',
          }}
          aria-hidden="true"
        >
          {cursorChar}
        </motion.span>
      )}
      {/* Screen reader announcement */}
      <span className="sr-only">
        {isComplete ? text : 'Loading text...'}
      </span>
    </span>
  );
}

export default TypewriterText;
