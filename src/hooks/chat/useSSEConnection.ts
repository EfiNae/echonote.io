import { useState, useRef, useCallback, useEffect } from 'react';
import {
  ConnectionState,
  ConnectionManagerState,
  StreamError,
  RetryConfig,
  TimeoutConfig,
  DEFAULT_RETRY_CONFIG,
  DEFAULT_TIMEOUT_CONFIG,
} from '@/types/streaming';

interface UseSSEConnectionOptions {
  retryConfig?: Partial<RetryConfig>;
  timeoutConfig?: Partial<TimeoutConfig>;
  onConnectionStateChange?: (state: ConnectionState) => void;
  onRetryAttempt?: (attemptNumber: number, delayMs: number) => void;
  onTimeout?: (timeoutMs: number) => void;
  onRecovery?: () => void;
}

/**
 * useSSEConnection - Robust SSE connection manager with retry logic
 *
 * Features:
 * - Exponential backoff reconnection (1s → 2s → 4s, max 10s)
 * - Timeout detection (30s for stalled streams)
 * - Connection state tracking
 * - Error classification (network, timeout, server, parse)
 * - Graceful cleanup on unmount
 */
export function useSSEConnection(options: UseSSEConnectionOptions = {}) {
  const retryConfig: RetryConfig = {
    ...DEFAULT_RETRY_CONFIG,
    ...options.retryConfig,
  };

  const timeoutConfig: TimeoutConfig = {
    ...DEFAULT_TIMEOUT_CONFIG,
    ...options.timeoutConfig,
  };

  // Connection manager state
  const [state, setState] = useState<ConnectionManagerState>({
    state: 'idle',
    attemptCount: 0,
    lastError: null,
    isRetrying: false,
    nextRetryDelayMs: null,
  });

  // Refs for timers and cleanup
  const timeoutTimerRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const abortControllerRef = useRef<AbortController | null>(null);

  // Callback refs (prevent stale closures)
  const callbacksRef = useRef(options);
  useEffect(() => {
    callbacksRef.current = options;
  }, [options]);

  /**
   * Calculate exponential backoff delay
   */
  const calculateBackoffDelay = useCallback((attemptNumber: number): number => {
    const delay = Math.min(
      retryConfig.initialDelayMs * Math.pow(retryConfig.backoffMultiplier, attemptNumber - 1),
      retryConfig.maxDelayMs
    );
    return delay;
  }, [retryConfig]);

  /**
   * Classify error type for retry logic
   */
  const classifyError = useCallback((error: Error, response?: Response): StreamError => {
    const timestamp = Date.now();

    // Abort errors are not retriable
    if (error.name === 'AbortError') {
      return {
        type: 'abort',
        message: 'Stream was cancelled',
        timestamp,
        retriable: false,
        originalError: error,
      };
    }

    // Network/fetch errors are retriable
    if (error.message.includes('fetch') || error.message.includes('network')) {
      return {
        type: 'network',
        message: 'Network connection failed',
        timestamp,
        retriable: true,
        originalError: error,
      };
    }

    // Server errors (4xx/5xx)
    if (response && !response.ok) {
      const isServerError = response.status >= 500;
      return {
        type: 'server',
        message: `Server error: ${response.status}`,
        timestamp,
        retriable: isServerError, // Only retry 5xx errors
        originalError: error,
      };
    }

    // Parse errors are not retriable
    if (error.message.includes('JSON') || error.message.includes('parse')) {
      return {
        type: 'parse',
        message: 'Failed to parse server response',
        timestamp,
        retriable: false,
        originalError: error,
      };
    }

    // Unknown errors - retry once
    return {
      type: 'unknown',
      message: error.message || 'Unknown error',
      timestamp,
      retriable: true,
      originalError: error,
    };
  }, []);

  /**
   * Update connection state
   */
  const updateState = useCallback((updates: Partial<ConnectionManagerState>) => {
    setState(prev => {
      const newState = { ...prev, ...updates };

      // Notify state change callback
      if (updates.state && callbacksRef.current.onConnectionStateChange) {
        callbacksRef.current.onConnectionStateChange(updates.state);
      }

      return newState;
    });
  }, []);

  /**
   * Start timeout timer
   */
  const startTimeoutTimer = useCallback(() => {
    // Clear existing timer
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current);
    }

    lastActivityRef.current = Date.now();

    timeoutTimerRef.current = setTimeout(() => {
      const timeSinceActivity = Date.now() - lastActivityRef.current;

      if (timeSinceActivity >= timeoutConfig.streamTimeoutMs) {
        console.warn('[useSSEConnection] Stream timeout detected');

        // Abort current connection
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }

        // Notify timeout callback
        callbacksRef.current.onTimeout?.(timeoutConfig.streamTimeoutMs);

        // Update state to error
        updateState({
          state: 'error',
          lastError: {
            type: 'timeout',
            message: `Stream stalled for ${timeoutConfig.streamTimeoutMs}ms`,
            timestamp: Date.now(),
            retriable: true,
          },
        });
      }
    }, timeoutConfig.streamTimeoutMs);
  }, [timeoutConfig.streamTimeoutMs, updateState]);

  /**
   * Reset timeout timer (call on each chunk received)
   */
  const resetTimeoutTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    startTimeoutTimer();
  }, [startTimeoutTimer]);

  /**
   * Stop timeout timer
   */
  const stopTimeoutTimer = useCallback(() => {
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
  }, []);

  /**
   * Attempt retry with exponential backoff
   */
  const attemptRetry = useCallback((
    streamFn: () => Promise<void>,
    currentAttempt: number
  ) => {
    if (currentAttempt >= retryConfig.maxAttempts) {
      console.error('[useSSEConnection] Max retry attempts reached');
      updateState({
        state: 'error',
        isRetrying: false,
        nextRetryDelayMs: null,
      });
      return;
    }

    const delayMs = calculateBackoffDelay(currentAttempt + 1);
    console.log(`[useSSEConnection] Retrying in ${delayMs}ms (attempt ${currentAttempt + 1}/${retryConfig.maxAttempts})`);

    updateState({
      state: 'reconnecting',
      isRetrying: true,
      attemptCount: currentAttempt + 1,
      nextRetryDelayMs: delayMs,
    });

    // Notify retry callback
    callbacksRef.current.onRetryAttempt?.(currentAttempt + 1, delayMs);

    retryTimerRef.current = setTimeout(() => {
      streamFn();
    }, delayMs);
  }, [retryConfig.maxAttempts, calculateBackoffDelay, updateState]);

  /**
   * Create new AbortController
   */
  const createAbortController = useCallback((): AbortController => {
    // Clean up existing controller
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    return controller;
  }, []);

  /**
   * Handle connection success
   */
  const handleConnectionSuccess = useCallback(() => {
    console.log('[useSSEConnection] Connection successful');

    // Reset retry state
    updateState({
      state: 'connected',
      attemptCount: 0,
      isRetrying: false,
      nextRetryDelayMs: null,
      lastError: null,
    });

    // Notify recovery if this was a retry
    if (state.attemptCount > 0) {
      callbacksRef.current.onRecovery?.();
    }

    // Start timeout monitoring
    startTimeoutTimer();
  }, [updateState, state.attemptCount, startTimeoutTimer]);

  /**
   * Handle connection error
   */
  const handleConnectionError = useCallback((
    error: Error,
    response?: Response,
    streamFn?: () => Promise<void>
  ) => {
    console.error('[useSSEConnection] Connection error:', error);

    // Classify error
    const classifiedError = classifyError(error, response);

    // Update state
    updateState({
      state: 'error',
      lastError: classifiedError,
    });

    // Attempt retry if error is retriable
    if (classifiedError.retriable && streamFn) {
      attemptRetry(streamFn, state.attemptCount);
    } else {
      // Non-retriable error - give up
      updateState({
        isRetrying: false,
        nextRetryDelayMs: null,
      });
    }

    // Stop timeout timer
    stopTimeoutTimer();
  }, [classifyError, updateState, attemptRetry, state.attemptCount, stopTimeoutTimer]);

  /**
   * Cleanup function
   */
  const cleanup = useCallback(() => {
    // Abort any active connection
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // Clear timers
    stopTimeoutTimer();
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    // Reset state
    updateState({
      state: 'closed',
      attemptCount: 0,
      isRetrying: false,
      nextRetryDelayMs: null,
    });
  }, [stopTimeoutTimer, updateState]);

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    // State
    state: state.state,
    attemptCount: state.attemptCount,
    lastError: state.lastError,
    isRetrying: state.isRetrying,
    nextRetryDelayMs: state.nextRetryDelayMs,

    // Methods
    createAbortController,
    handleConnectionSuccess,
    handleConnectionError,
    resetTimeoutTimer,
    stopTimeoutTimer,
    cleanup,
  };
}
