import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';

interface SequenceItem {
  /** The text to type */
  text: string;
  /** Milliseconds to pause after this phrase (default: 1500) */
  pauseAfter?: number;
}

interface TypewriterSequenceProps {
  /** Array of text sequences with optional pauses */
  sequences: SequenceItem[];
  /** Characters per second (default: 40) */
  speed?: number;
  /** Characters per second when deleting (default: speed * 2) */
  deleteSpeed?: number;
  /** Loop through sequences indefinitely (default: false) */
  loop?: boolean;
  /** Show blinking cursor (default: true) */
  showCursor?: boolean;
  /** Callback when all sequences complete (only fires if loop=false) */
  onComplete?: () => void;
  /** Callback when a sequence item completes */
  onSequenceComplete?: (index: number) => void;
  /** Additional CSS classes */
  className?: string;
  /** If true, respects prefers-reduced-motion */
  respectReducedMotion?: boolean;
  /** Initial delay before starting (default: 0) */
  initialDelay?: number;
}

/**
 * TypewriterSequence - Multi-phrase typewriter animation with pauses
 *
 * Perfect for landing pages, hero sections, and rotating taglines.
 *
 * @example
 * <TypewriterSequence
 *   sequences={[
 *     { text: "Record your thoughts", pauseAfter: 2000 },
 *     { text: "Transcribe instantly", pauseAfter: 2000 },
 *     { text: "Never forget an idea", pauseAfter: 2000 },
 *   ]}
 *   loop
 *   speed={50}
 * />
 */
export function TypewriterSequence({
  sequences,
  speed = 40,
  deleteSpeed,
  loop = false,
  showCursor = true,
  onComplete,
  onSequenceComplete,
  className,
  respectReducedMotion = true,
  initialDelay = 0,
}: TypewriterSequenceProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [phase, setPhase] = useState<'typing' | 'pausing' | 'deleting' | 'complete'>('typing');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  const animationRef = useRef<ReturnType<typeof animate> | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const effectiveDeleteSpeed = deleteSpeed ?? speed * 2;
  const currentSequence = sequences[currentIndex];
  const isLastSequence = currentIndex === sequences.length - 1;

  // Check for reduced motion preference
  useEffect(() => {
    if (!respectReducedMotion) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [respectReducedMotion]);

  // Handle initial delay
  useEffect(() => {
    if (prefersReducedMotion) {
      setIsStarted(true);
      return;
    }

    const timeout = setTimeout(() => setIsStarted(true), initialDelay);
    return () => clearTimeout(timeout);
  }, [initialDelay, prefersReducedMotion]);

  // Handle reduced motion - show first text immediately
  useEffect(() => {
    if (prefersReducedMotion && sequences.length > 0) {
      setDisplayedText(sequences[0].text);
      setPhase('complete');
      onComplete?.();
    }
  }, [prefersReducedMotion, sequences, onComplete]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      animationRef.current?.stop();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // Animation state machine
  useEffect(() => {
    if (!isStarted || prefersReducedMotion || !currentSequence) return;

    const targetText = currentSequence.text;
    const pauseDuration = currentSequence.pauseAfter ?? 1500;

    const animateTyping = () => {
      const charCount = { value: 0 };
      const duration = targetText.length / speed;

      animationRef.current = animate(charCount, { value: targetText.length }, {
        type: 'tween',
        duration,
        ease: 'linear',
        onUpdate: () => {
          setDisplayedText(targetText.slice(0, Math.round(charCount.value)));
        },
        onComplete: () => {
          onSequenceComplete?.(currentIndex);
          setPhase('pausing');
        },
      });
    };

    const animatePause = () => {
      timeoutRef.current = setTimeout(() => {
        if (isLastSequence && !loop) {
          setPhase('complete');
          onComplete?.();
        } else {
          setPhase('deleting');
        }
      }, pauseDuration);
    };

    const animateDeleting = () => {
      const charCount = { value: displayedText.length };
      const duration = displayedText.length / effectiveDeleteSpeed;

      animationRef.current = animate(charCount, { value: 0 }, {
        type: 'tween',
        duration,
        ease: 'linear',
        onUpdate: () => {
          setDisplayedText(currentSequence.text.slice(0, Math.round(charCount.value)));
        },
        onComplete: () => {
          const nextIndex = isLastSequence ? 0 : currentIndex + 1;
          setCurrentIndex(nextIndex);
          setPhase('typing');
        },
      });
    };

    switch (phase) {
      case 'typing':
        animateTyping();
        break;
      case 'pausing':
        animatePause();
        break;
      case 'deleting':
        animateDeleting();
        break;
    }

    return () => {
      animationRef.current?.stop();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [
    isStarted,
    phase,
    currentIndex,
    currentSequence,
    speed,
    effectiveDeleteSpeed,
    loop,
    isLastSequence,
    prefersReducedMotion,
    displayedText.length,
    onComplete,
    onSequenceComplete,
  ]);

  return (
    <span
      className={cn('relative', className)}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span>{displayedText}</span>
      {showCursor && phase !== 'complete' && (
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
        />
      )}
      {/* Screen reader announcement */}
      <span className="sr-only">
        {phase === 'complete' ? displayedText : `Showing: ${displayedText}`}
      </span>
    </span>
  );
}

export default TypewriterSequence;
