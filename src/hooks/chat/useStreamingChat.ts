import { useState, useCallback, useRef, useEffect } from 'react';
import { aiChatService, StreamingCallbacks } from '@/services/aiChatService';
import { ChatMessage } from './types';
import { PersonaType } from '@/types/personas';
import { usePageVisibility } from '@/hooks/usePageVisibility';

// Simplified streaming state for the UI (reasoning steps removed)
export interface ChatStreamingState {
  isStreaming: boolean;
  isThinking: boolean;
  contentText: string;
  elapsedTime: number;
  error: string | null;
}

interface UseStreamingChatOptions {
  onStreamComplete?: (content: string) => void;
  onError?: (error: string) => void;
}

// Adaptive flush interval constants
const MIN_FLUSH_INTERVAL_MS = 33;  // 30fps for fast streams (high velocity)
const MAX_FLUSH_INTERVAL_MS = 100; // 10fps for slow streams (low velocity)
const DEFAULT_FLUSH_INTERVAL_MS = 50; // 20fps default (medium velocity)

// Velocity thresholds (chunks per second)
const HIGH_VELOCITY_THRESHOLD = 20; // >20 chunks/sec = fast stream
const LOW_VELOCITY_THRESHOLD = 5;   // <5 chunks/sec = slow stream

// Memory management constants
const MAX_CONTENT_LENGTH = 100000; // 100k characters max
const WARNING_THRESHOLD = 50000;   // Warn at 50k characters
const TRUNCATION_BUFFER = 10000;   // Keep last 10k chars when truncating

// Short response handling constants
const SHORT_RESPONSE_THRESHOLD = 50; // Responses under 50 chars are considered "short"
const EMPTY_RESPONSE_THRESHOLD = 5;  // Responses under 5 chars are considered "empty"
const MIN_DISPLAY_TIME_MS = 800;     // Minimum time to show streaming state (prevents too-fast completion)

/**
 * Hook for managing streaming chat responses with reasoning display
 * Uses BUFFERED state updates to prevent infinite re-render loops
 * Updates UI at ~20fps instead of hundreds of times per second
 */
export function useStreamingChat(options: UseStreamingChatOptions = {}) {
  const [state, setState] = useState<ChatStreamingState>({
    isStreaming: false,
    isThinking: false,
    contentText: '',
    elapsedTime: 0,
    error: null,
  });

  // Page visibility tracking for tab backgrounding edge case
  const { isVisible, getHiddenDuration } = usePageVisibility();
  const wasBackgroundedRef = useRef<boolean>(false);

  // Refs for streaming (don't trigger re-renders)
  const abortControllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // BUFFERING: Store incoming data in refs, flush to state periodically
  const contentBufferRef = useRef<string>('');
  const flushIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isThinkingRef = useRef<boolean>(true);
  const needsFlushRef = useRef<boolean>(false);

  // ADAPTIVE THROTTLING: Track chunk velocity for dynamic flush intervals
  const chunkTimestampsRef = useRef<number[]>([]); // Timestamps of recent chunks
  const currentFlushIntervalRef = useRef<number>(DEFAULT_FLUSH_INTERVAL_MS);
  const velocityCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Memoize options callbacks to prevent stale closures
  const onStreamCompleteRef = useRef(options.onStreamComplete);
  const onErrorRef = useRef(options.onError);
  useEffect(() => {
    onStreamCompleteRef.current = options.onStreamComplete;
    onErrorRef.current = options.onError;
  }, [options.onStreamComplete, options.onError]);

  /**
   * Calculate chunk velocity (chunks per second) based on recent timestamps
   */
  const calculateChunkVelocity = useCallback((): number => {
    const now = Date.now();
    const recentWindow = 2000; // Look at last 2 seconds

    // Filter timestamps within recent window
    const recentChunks = chunkTimestampsRef.current.filter(
      timestamp => now - timestamp < recentWindow
    );

    if (recentChunks.length === 0) return 0;

    // Calculate chunks per second
    const chunksPerSecond = (recentChunks.length / recentWindow) * 1000;
    return chunksPerSecond;
  }, []);

  /**
   * Determine optimal flush interval based on chunk velocity
   * Fast streams (>20 chunks/sec) → 33ms (30fps)
   * Medium streams (5-20 chunks/sec) → 50ms (20fps)
   * Slow streams (<5 chunks/sec) → 100ms (10fps)
   */
  const getOptimalFlushInterval = useCallback((): number => {
    const velocity = calculateChunkVelocity();

    if (velocity > HIGH_VELOCITY_THRESHOLD) {
      return MIN_FLUSH_INTERVAL_MS; // Fast stream: 30fps
    } else if (velocity < LOW_VELOCITY_THRESHOLD) {
      return MAX_FLUSH_INTERVAL_MS; // Slow stream: 10fps
    } else {
      return DEFAULT_FLUSH_INTERVAL_MS; // Medium stream: 20fps
    }
  }, [calculateChunkVelocity]);

  /**
   * Record chunk arrival for velocity tracking
   */
  const recordChunkArrival = useCallback(() => {
    const now = Date.now();
    chunkTimestampsRef.current.push(now);

    // Keep only last 100 timestamps to prevent memory bloat
    if (chunkTimestampsRef.current.length > 100) {
      chunkTimestampsRef.current = chunkTimestampsRef.current.slice(-100);
    }
  }, []);

  // Flush buffered data to state (called every FLUSH_INTERVAL_MS)
  const flushBufferToState = useCallback(() => {
    if (!needsFlushRef.current) return;

    setState(prev => ({
      ...prev,
      contentText: contentBufferRef.current,
      isThinking: isThinkingRef.current,
    }));

    needsFlushRef.current = false;
  }, []);

  /**
   * Adjust flush interval dynamically based on current chunk velocity
   * Called every 2 seconds during streaming
   */
  const adjustFlushInterval = useCallback(() => {
    const optimalInterval = getOptimalFlushInterval();

    // Only restart interval if the optimal interval changed significantly (>10ms difference)
    if (Math.abs(optimalInterval - currentFlushIntervalRef.current) > 10) {
      console.log(
        `[useStreamingChat] Adjusting flush interval: ${currentFlushIntervalRef.current}ms → ${optimalInterval}ms (velocity: ${calculateChunkVelocity().toFixed(1)} chunks/sec)`
      );

      currentFlushIntervalRef.current = optimalInterval;

      // Restart flush interval with new timing
      if (flushIntervalRef.current) {
        clearInterval(flushIntervalRef.current);
        flushIntervalRef.current = setInterval(flushBufferToState, optimalInterval);
      }
    }
  }, [getOptimalFlushInterval, calculateChunkVelocity, flushBufferToState]);

  // Start the flush interval with adaptive throttling
  const startFlushing = useCallback(() => {
    if (flushIntervalRef.current) return; // Already running

    // Start with default interval
    currentFlushIntervalRef.current = DEFAULT_FLUSH_INTERVAL_MS;
    flushIntervalRef.current = setInterval(flushBufferToState, DEFAULT_FLUSH_INTERVAL_MS);

    // Start periodic velocity checks (every 2 seconds)
    velocityCheckIntervalRef.current = setInterval(adjustFlushInterval, 2000);
  }, [flushBufferToState, adjustFlushInterval]);

  // Stop the flush interval and velocity checks
  const stopFlushing = useCallback(() => {
    if (flushIntervalRef.current) {
      clearInterval(flushIntervalRef.current);
      flushIntervalRef.current = null;
    }

    if (velocityCheckIntervalRef.current) {
      clearInterval(velocityCheckIntervalRef.current);
      velocityCheckIntervalRef.current = null;
    }

    // Final flush to ensure all data is shown
    flushBufferToState();
  }, [flushBufferToState]);

  // Start elapsed time timer (optimized to update every 2s instead of 1s)
  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setState(prev => ({ ...prev, elapsedTime: elapsed }));
    }, 2000); // Update every 2 seconds (50% reduction in state updates)
  }, []);

  // Stop the timer
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Reset state and buffers
  const reset = useCallback(() => {
    stopTimer();
    stopFlushing();

    // Clear buffers
    contentBufferRef.current = '';
    isThinkingRef.current = true;
    needsFlushRef.current = false;

    // Clear adaptive throttling state
    chunkTimestampsRef.current = [];
    currentFlushIntervalRef.current = DEFAULT_FLUSH_INTERVAL_MS;

    setState({
      isStreaming: false,
      isThinking: false,
      contentText: '',
      elapsedTime: 0,
      error: null,
    });
  }, [stopTimer, stopFlushing]);

  // Abort current stream
  const abort = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    stopTimer();
    stopFlushing();
    setState(prev => ({
      ...prev,
      isStreaming: false,
      isThinking: false,
    }));
  }, [stopTimer, stopFlushing]);

  // Handle tab visibility changes during streaming (tab backgrounding edge case)
  useEffect(() => {
    // Only act if currently streaming
    if (!state.isStreaming) {
      wasBackgroundedRef.current = false;
      return;
    }

    if (!isVisible) {
      // Tab became hidden while streaming
      wasBackgroundedRef.current = true;
      console.log('[useStreamingChat] Tab hidden during streaming - timers may be throttled by browser');
    } else if (wasBackgroundedRef.current) {
      // Tab became visible after being backgrounded during streaming
      const hiddenDuration = getHiddenDuration();

      console.log(
        `[useStreamingChat] Tab visible again after ${hiddenDuration ? (hiddenDuration / 1000).toFixed(1) + 's' : 'unknown duration'} - forcing flush`
      );

      // Force an immediate flush to ensure latest content is shown
      // (browser may have throttled our interval while tab was hidden)
      flushBufferToState();

      // Reset flag
      wasBackgroundedRef.current = false;
    }
  }, [isVisible, state.isStreaming, getHiddenDuration, flushBufferToState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      stopFlushing();
    };
  }, [stopTimer, stopFlushing]);

  // Start streaming a message
  const streamMessage = useCallback(async (
    messages: ChatMessage[],
    streamOptions: {
      chatId?: string;
      noteIds?: string[];
      metaSummaryIds?: string[];
      persona?: PersonaType;
      reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high';
      enableWebSearch?: boolean;
    }
  ): Promise<string | null> => {
    console.log('[useStreamingChat] Stream starting');

    // Reset and start
    reset();

    // Initialize buffers
    contentBufferRef.current = '';
    isThinkingRef.current = true;

    setState(prev => ({
      ...prev,
      isStreaming: true,
      isThinking: true,
    }));

    startTimer();
    startFlushing(); // Start the buffered update cycle

    return new Promise((resolve, reject) => {
      let chunkCount = 0;

      const callbacks: StreamingCallbacks = {
        // Reasoning chunks just keep us in "thinking" state - no longer tracked/displayed
        onReasoningChunk: () => {
          chunkCount++;
          recordChunkArrival(); // Track for adaptive throttling
          isThinkingRef.current = true;
          needsFlushRef.current = true;
        },

        onContentChunk: (chunk) => {
          chunkCount++;
          recordChunkArrival(); // Track for adaptive throttling

          // Memory management: Check buffer size before appending
          const newLength = contentBufferRef.current.length + chunk.length;

          if (newLength > MAX_CONTENT_LENGTH) {
            console.warn('[useStreamingChat] Content buffer exceeded max length, truncating...');

            // Keep last TRUNCATION_BUFFER characters
            contentBufferRef.current = contentBufferRef.current.slice(-TRUNCATION_BUFFER) + chunk;

            // Notify user via state
            setState(prev => ({
              ...prev,
              error: 'Response too long - truncated to last 10,000 characters',
            }));
          } else {
            contentBufferRef.current += chunk;

            // Warn at 50% threshold (only once)
            if (newLength > WARNING_THRESHOLD && contentBufferRef.current.length <= WARNING_THRESHOLD) {
              console.warn(`[useStreamingChat] Content buffer approaching limit: ${newLength} / ${MAX_CONTENT_LENGTH} chars`);
            }
          }

          isThinkingRef.current = false; // No longer thinking once content starts
          needsFlushRef.current = true; // Mark that we need to flush
        },

        onComplete: (content) => {
          console.log('[useStreamingChat] Stream complete:', content.length, 'chars,', chunkCount, 'chunks');

          const contentLength = content.trim().length;
          const elapsedTime = Date.now() - startTimeRef.current;

          // Handle empty/short response edge cases
          if (contentLength <= EMPTY_RESPONSE_THRESHOLD) {
            console.warn(`[useStreamingChat] Empty or nearly empty response (${contentLength} chars) - this may indicate an error`);
          } else if (contentLength <= SHORT_RESPONSE_THRESHOLD) {
            console.log(`[useStreamingChat] Short response detected (${contentLength} chars) - ensuring minimum display time`);
          }

          // For very short/fast responses, ensure minimum display time so user perceives the response
          // This prevents jarring "flash" where loading state appears and disappears too quickly
          const minDisplayDelay = Math.max(0, MIN_DISPLAY_TIME_MS - elapsedTime);

          const completeStream = () => {
            stopTimer();
            stopFlushing();

            // Provide helpful message for truly empty responses
            const finalContent = contentLength === 0
              ? '_No response received. Please try again._'
              : content;

            // Final state update with complete data
            setState(prev => ({
              ...prev,
              isStreaming: false,
              isThinking: false,
              contentText: finalContent,
            }));

            onStreamCompleteRef.current?.(finalContent);
            resolve(finalContent);
          };

          if (minDisplayDelay > 0) {
            // Wait minimum display time before completing (prevents too-fast flash)
            console.log(`[useStreamingChat] Delaying completion by ${minDisplayDelay}ms to meet minimum display time`);
            setTimeout(completeStream, minDisplayDelay);
          } else {
            // Complete immediately
            completeStream();
          }
        },

        onError: (error) => {
          console.error('[useStreamingChat] Stream error:', error);

          stopTimer();
          stopFlushing();

          setState(prev => ({
            ...prev,
            isStreaming: false,
            isThinking: false,
            error,
          }));

          onErrorRef.current?.(error);
          reject(new Error(error));
        },
      };

      // Start the stream
      aiChatService.streamChatCompletion(messages, {
        chatId: streamOptions.chatId,
        noteIds: streamOptions.noteIds,
        metaSummaryIds: streamOptions.metaSummaryIds,
        persona: streamOptions.persona || 'code_tester',
        reasoningEffort: streamOptions.reasoningEffort || 'medium',
        enableWebSearch: streamOptions.enableWebSearch,
      }, callbacks).then(controller => {
        abortControllerRef.current = controller;
      }).catch(error => {
        console.error('[useStreamingChat] Failed to start stream:', error);
        stopTimer();
        stopFlushing();
        setState(prev => ({
          ...prev,
          isStreaming: false,
          isThinking: false,
          error: error.message,
        }));
        reject(error);
      });
    });
  }, [reset, startTimer, stopTimer, startFlushing, stopFlushing, recordChunkArrival]);

  return {
    // State
    ...state,

    // Actions
    streamMessage,
    abort,
    reset,
  };
}
