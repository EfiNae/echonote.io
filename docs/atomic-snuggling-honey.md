# SSE Streaming Enhancement Plan for EchoNote

## Executive Summary

This plan provides a comprehensive enhancement strategy for EchoNote's Server-Sent Events (SSE) streaming implementation. The current system uses Fetch Streams API with excellent performance optimizations (16ms batching, 50ms UI updates) but lacks critical reliability features like reconnection logic, timeout handling, and accessibility support.

**Estimated Timeline**: 45-60 hours (3-4 weeks for 1 developer, 2 weeks for 2 developers)
**Breaking Changes**: None - fully backward compatible
**Risk Level**: Low - incremental improvements, existing functionality preserved

---

## Current Architecture Analysis

### Strengths
✅ **High Performance**: 16ms batching (60fps) in service layer, 50ms buffering (20fps) in UI
✅ **Smart Rendering**: Custom memo skips <10 char changes, plain text during streaming
✅ **Intelligent Auto-scroll**: 150ms debounce, 50px bottom threshold, manual scroll detection
✅ **Dual Stream Support**: Separate reasoning/content handling for GPT-5 code_tester persona
✅ **AbortController Integration**: Clean cancellation via `abortController.abort()`

### Critical Gaps
❌ **No Reconnection Logic**: Stream failures are permanent (user must manually regenerate)
❌ **No Timeout Detection**: Stalled streams hang indefinitely
❌ **Unlimited Buffers**: Memory leak risk for very long responses (>50k chars)
❌ **Lost Partial Responses**: No recovery mechanism on mid-stream errors
❌ **Accessibility Gaps**: No ARIA live regions for screen readers
❌ **Suboptimal Cursor UX**: Linear easing, slow blink (1s), no fade-out

### Key Files
- `/src/services/aiChatService.ts:228-374` - Stream parsing, SSE handling, batching
- `/src/hooks/chat/useStreamingChat.ts` - UI state management, 50ms flush interval
- `/src/components/brainstorming/chat/StreamingText.tsx` - Display component, cursor animation
- `/src/components/brainstorming/chat/MessageList.tsx:57-122` - Auto-scroll logic
- `/src/components/brainstorming/chat/MessageBubble.tsx:165-246` - Message rendering

---

## Implementation Plan by Priority

**USER PREFERENCES CONFIRMED**:
- ✅ **Timeline**: Foundation first (build reliability infrastructure before UX polish)
- ✅ **Memory**: Hard limit at 100k chars with truncation to last 10k
- ✅ **Errors**: Inline error messages in chat (NOT banner or toast)
- ✅ **Recovery**: Manual 'Recover' button for partial responses

### PHASE 1: Foundation & Reliability (Week 1 - 13 hours)

#### 1.1 TypeScript Interfaces Consolidation (1 hour)
**Impact**: Medium | **Effort**: Easy | **Priority**: HIGH

**File**: `/src/components/brainstorming/chat/StreamingText.tsx:52-64`

**Changes**:
```typescript
// BEFORE (Linear, 1s)
<motion.span
  className="typing-cursor"
  animate={{ opacity: [1, 0] }}
  transition={{
    repeat: Infinity,
    repeatType: "reverse",
    duration: 1,
    ease: "linear"
  }}
/>

// AFTER (EaseInOut, 0.8s, fade-out, reduced motion support)
{shouldShowCursor && (
  <AnimatePresence>
    <motion.span
      className="typing-cursor"
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 0.2] }}
      exit={{ opacity: 0 }}
      transition={{
        repeat: Infinity,
        repeatType: "reverse",
        duration: 0.8,
        ease: "easeInOut",
        // Respect prefers-reduced-motion
        ...(prefersReducedMotion && { duration: 0 })
      }}
      aria-hidden="true"
    >
      ▊
    </motion.span>
  </AnimatePresence>
)}
```

**Additional Changes**:
- Add `usePrefersReducedMotion` hook detection
- Change cursor character from default to `▊` for better visibility
- Smooth fade-out when streaming completes

---

#### 1.2 Smooth Transitions with AnimatePresence (2 hours)
**Impact**: High | **Effort**: Easy | **Priority**: HIGH

**File**: `/src/components/brainstorming/chat/StreamingText.tsx:36-49`

**Changes**:
```typescript
// Add AnimatePresence for smooth plain text → markdown transition
<AnimatePresence mode="wait">
  {isStreaming ? (
    <motion.span
      key="streaming-text"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="whitespace-pre-wrap"
    >
      {text}
    </motion.span>
  ) : renderMarkdown ? (
    <motion.div
      key="markdown-content"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="prose prose-sm dark:prose-invert max-w-none"
    >
      <ReactMarkdown>{text}</ReactMarkdown>
    </motion.div>
  ) : (
    <span className="whitespace-pre-wrap">{text}</span>
  )}
</AnimatePresence>
```

**Benefits**:
- Eliminates jarring "flash" when markdown renders
- Subtle 300ms fade provides professional polish
- Respects reduced motion preferences

---

#### 1.3 Enhanced Auto-Scroll (3 hours)
**Impact**: High | **Effort**: Moderate | **Priority**: HIGH

**File**: `/src/components/brainstorming/chat/MessageList.tsx:57-122`

**Improvements**:
1. **Dynamic Bottom Threshold**: Change from fixed 50px to 10% of viewport height
2. **Velocity-Based Detection**: Don't auto-scroll if user is actively scrolling up
3. **Smart Re-enable**: Only re-enable auto-scroll if user scrolls to within 5% of bottom

```typescript
// Enhanced scroll detection
const handleScroll = useCallback(() => {
  if (isAutoScrollingRef.current) return;

  isActivelyScrollingRef.current = true;

  if (scrollDebounceRef.current) {
    clearTimeout(scrollDebounceRef.current);
  }

  scrollDebounceRef.current = window.setTimeout(() => {
    isActivelyScrollingRef.current = false;

    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

      // IMPROVED: Dynamic threshold (10% of viewport instead of fixed 50px)
      const dynamicThreshold = clientHeight * 0.1;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
      const isAtBottom = distanceFromBottom < dynamicThreshold;

      // IMPROVED: Only re-enable if within 5% (prevents accidental re-enable)
      const isNearBottom = distanceFromBottom < clientHeight * 0.05;

      if (isNearBottom || isAtBottom) {
        setUserHasScrolledUp(false);
      } else {
        setUserHasScrolledUp(true);
      }
    }
    scrollDebounceRef.current = null;
  }, 150);
}, []);
```

---

#### 1.4 ARIA Live Regions for Accessibility (2 hours)
**Impact**: Medium | **Effort**: Easy | **Priority**: MEDIUM

**File**: `/src/components/brainstorming/chat/MessageBubble.tsx:195-246`

**Changes**:
```typescript
{/* Add ARIA live region for screen readers */}
<div
  role="status"
  aria-live="polite"
  aria-atomic="true"
  className="sr-only"
>
  {isStreaming && isThinking && "AI is thinking"}
  {isStreaming && !isThinking && `AI is responding: ${content}`}
  {!isStreaming && content && "AI response complete"}
</div>

{/* Existing message content with proper ARIA labels */}
<div
  className="prose..."
  aria-label={isStreaming ? "AI response in progress" : "AI response"}
>
  {/* StreamingText or ReactMarkdown */}
</div>
```

**Additional Changes**:
- Add `aria-live="polite"` to announce streaming status changes
- Use `sr-only` class to hide visual announcements
- Add keyboard controls for pause/resume (optional)

---

### PHASE 2: UX Polish (Week 2 - 8 hours)

#### 2.1 Cursor Animation Refinement (1 hour)
**Impact**: Medium | **Effort**: Easy | **Priority**: MEDIUM

**New File**: `/src/types/streaming.ts`

```typescript
/**
 * Streaming Types for SSE Implementation
 * Consolidated TypeScript interfaces for connection management and state tracking
 */

// Connection States
export type ConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error'
  | 'closed';

// Error Classification
export type StreamErrorType =
  | 'network'          // Network/fetch failures
  | 'timeout'          // Stream stalled (no data for 30s)
  | 'server'           // Server returned error event
  | 'parse'            // Malformed JSON/SSE data
  | 'abort'            // User cancelled
  | 'unknown';

export interface StreamError {
  type: StreamErrorType;
  message: string;
  timestamp: number;
  retriable: boolean;
  originalError?: Error;
}

// Retry Configuration
export interface RetryConfig {
  maxAttempts: number;        // Default: 3
  initialDelayMs: number;     // Default: 1000 (1s)
  maxDelayMs: number;         // Default: 10000 (10s)
  backoffMultiplier: number;  // Default: 2 (exponential)
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
};

// Timeout Configuration
export interface TimeoutConfig {
  streamTimeoutMs: number;     // Default: 30000 (30s)
  connectTimeoutMs: number;    // Default: 10000 (10s)
}

export const DEFAULT_TIMEOUT_CONFIG: TimeoutConfig = {
  streamTimeoutMs: 30000,
  connectTimeoutMs: 10000,
};

// Connection Manager State
export interface ConnectionManagerState {
  state: ConnectionState;
  attemptCount: number;
  lastError: StreamError | null;
  isRetrying: boolean;
  nextRetryDelayMs: number | null;
}

// SSE Connection Callbacks (extends existing StreamingCallbacks)
export interface SSEConnectionCallbacks {
  onConnectionStateChange?: (state: ConnectionState) => void;
  onRetryAttempt?: (attemptNumber: number, delayMs: number) => void;
  onTimeout?: (timeoutMs: number) => void;
  onRecovery?: () => void;
}
```

**Usage**: Import in all streaming-related files for type safety

---

**Changes**: Move cursor animation code from Phase 1 here

---

#### 2.2 Smooth Transitions with AnimatePresence (2 hours)
**Impact**: High | **Effort**: Moderate | **Priority**: HIGH

**New File**: `/src/hooks/chat/useSSEConnection.ts`

```typescript
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  ConnectionState,
  ConnectionManagerState,
  StreamError,
  StreamErrorType,
  RetryConfig,
  TimeoutConfig,
  DEFAULT_RETRY_CONFIG,
  DEFAULT_TIMEOUT_CONFIG,
  SSEConnectionCallbacks,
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
```

**Integration**: Use this hook in `useStreamingChat.ts` to wrap the streaming call

---

**Changes**: Move AnimatePresence code from Phase 1 here

---

#### 2.3 Enhanced Auto-Scroll (3 hours)
**Impact**: High | **Effort**: Moderate | **Priority**: HIGH

**File**: `/src/services/aiChatService.ts:160-374`

**Key Changes**:

```typescript
// Add new callback types to StreamingCallbacks interface
export interface StreamingCallbacks {
  onReasoningChunk?: (chunk: string, stepId: string | null) => void;
  onContentChunk?: (chunk: string) => void;
  onComplete?: (fullContent: string, fullReasoning: string) => void;
  onError?: (error: string) => void;

  // NEW: Connection lifecycle callbacks
  onConnectionSuccess?: () => void;
  onChunkReceived?: () => void; // For timeout reset
  onStreamTimeout?: () => void;
}

// Inside streamChatCompletion function:
streamChatCompletion: async (
  messages: ChatMessage[],
  options: StreamingOptions,
  callbacks: StreamingCallbacks
): Promise<AbortController> => {
  const abortController = new AbortController();

  try {
    // ... existing auth and request setup ...

    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: { /* ... */ },
      body: JSON.stringify({ /* ... */ }),
      signal: abortController.signal,
    });

    // NEW: Handle non-200 responses for retry logic
    if (!response.ok) {
      const errorText = await response.text();
      const error = new Error(`API error: ${response.status} - ${errorText}`);
      (error as any).response = response; // Attach response for error classification
      throw error;
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    // NEW: Signal successful connection
    callbacks.onConnectionSuccess?.();

    // Process the stream...
    const processStream = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          // NEW: Reset timeout on each chunk
          callbacks.onChunkReceived?.();

          // ... existing chunk processing ...
        }

        // ... existing completion logic ...
      } catch (error: any) {
        if (error.name === 'AbortError') {
          console.log('[aiChatService] Stream aborted');
          return;
        }

        // NEW: Attach response to error for classification
        if (response) {
          (error as any).response = response;
        }

        throw error;
      }
    };

    processStream().catch(error => {
      console.error('[aiChatService] Streaming error:', error);
      callbacks.onError?.(error.message || 'Unknown streaming error');
    });

    return abortController;

  } catch (error: any) {
    console.error('[aiChatService] Error starting stream:', error);
    callbacks.onError?.(error.message || 'Failed to start streaming');
    return abortController;
  }
}
```

---

#### 1.4 Inline Error Message Component (1 hour)
**Impact**: High | **Effort**: Easy | **Priority**: HIGH

**File**: `/src/components/brainstorming/chat/MessageBubble.tsx`

**Changes**: Add inline error/reconnection messages in chat thread

```typescript
{/* Show inline error message for failed streams */}
{streamError && (
  <motion.div
    initial={{ opacity: 0, y: 5 }}
    animate={{ opacity: 1, y: 0 }}
    className="mt-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800"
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
```

**Benefits**:
- Error messages appear in context (next to failed message)
- No modal/banner interruption
- Clear reconnection status inline
- User can scroll through chat history while seeing error

---

#### 1.5 Recover Button Component (1 hour)
**Impact**: High | **Effort**: Easy | **Priority**: HIGH

**File**: `/src/components/brainstorming/chat/RecoverResponseButton.tsx`

**New Component**:
```typescript
import { motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import { useState, useEffect } from 'react';

interface PartialResponse {
  chatId: string;
  content: string;
  timestamp: number;
  error: string;
}

/**
 * RecoverResponseButton - Shows button to recover partial responses from localStorage
 * Appears at top of chat when partial response is detected
 */
export function RecoverResponseButton({ chatId, onRecover }: {
  chatId: string;
  onRecover: (content: string) => void;
}) {
  const [partialResponse, setPartialResponse] = useState<PartialResponse | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check for partial response on mount
    const stored = localStorage.getItem('partial-stream-response');
    if (stored) {
      try {
        const parsed: PartialResponse = JSON.parse(stored);

        // Only show if matches current chat and is recent (< 10 minutes)
        const isRecent = Date.now() - parsed.timestamp < 600000;
        const matchesChat = parsed.chatId === chatId;

        if (isRecent && matchesChat) {
          setPartialResponse(parsed);
        } else {
          // Clear stale data
          localStorage.removeItem('partial-stream-response');
        }
      } catch (e) {
        console.error('Failed to parse partial response:', e);
        localStorage.removeItem('partial-stream-response');
      }
    }
  }, [chatId]);

  const handleRecover = () => {
    if (partialResponse) {
      onRecover(partialResponse.content);
      localStorage.removeItem('partial-stream-response');
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    localStorage.removeItem('partial-stream-response');
    setDismissed(true);
  };

  if (!partialResponse || dismissed) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="mb-4 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg"
    >
      <div className="flex items-start gap-3">
        <RotateCcw className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />

        <div className="flex-grow">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
            Partial response available
          </p>
          <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
            A previous response was interrupted. Would you like to recover it?
          </p>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1 font-mono">
            {partialResponse.content.substring(0, 100)}...
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRecover}
            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
          >
            Recover
          </button>
          <button
            onClick={handleDismiss}
            className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
```

**Usage**: Add to top of `MessageList` component

```typescript
// In MessageList.tsx
import { RecoverResponseButton } from './RecoverResponseButton';

// In render:
<div className="...">
  <RecoverResponseButton
    chatId={chatId}
    onRecover={(content) => {
      // Insert recovered content as system message or prefill input
      console.log('Recovered partial response:', content);
    }}
  />
  {/* Existing messages */}
</div>
```

---

**Changes**: Move auto-scroll enhancements from Phase 1 here

---

#### 2.4 ARIA Live Regions for Accessibility (2 hours)
**Impact**: Medium | **Effort**: Easy | **Priority**: LOW

**File**: `/src/services/aiChatService.ts` (add at top)

```typescript
// Debug mode - enable via localStorage.setItem('DEBUG_STREAMING', 'true')
const DEBUG_STREAMING = typeof window !== 'undefined' &&
  localStorage.getItem('DEBUG_STREAMING') === 'true';

// Enhanced logging function
function debugLog(category: string, ...args: any[]) {
  if (DEBUG_STREAMING) {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    console.log(`[${timestamp}] [${category}]`, ...args);
  }
}

// Usage throughout the file:
debugLog('aiChatService', 'Starting streaming with', messages.length, 'messages');
debugLog('SSE', 'Received chunk:', parsed.type, chunk.substring(0, 50));
debugLog('Performance', 'Batch flush triggered, buffer size:', contentBuffer.length);
```

**Features**:
- Timestamped logs
- Category filtering
- Performance metrics
- Toggle via browser console: `localStorage.setItem('DEBUG_STREAMING', 'true')`

---

### PHASE 3: Performance & Edge Cases (Week 2-3 - 15 hours)

#### 3.1 Memory Management for Long Responses (3 hours)
**Impact**: High | **Effort**: Moderate | **Priority**: HIGH

**File**: `/src/hooks/chat/useStreamingChat.ts:185-190`

**Changes**:
```typescript
// Add memory management constants
const MAX_CONTENT_LENGTH = 100000; // 100k characters
const WARNING_THRESHOLD = 50000;   // 50k characters
const TRUNCATION_BUFFER = 10000;   // Keep last 10k chars when truncating

// In onContentChunk callback:
onContentChunk: (chunk) => {
  chunkCount++;

  // NEW: Check buffer size before appending
  const newLength = contentBufferRef.current.length + chunk.length;

  if (newLength > MAX_CONTENT_LENGTH) {
    console.warn('[useStreamingChat] Content buffer exceeded max length, truncating...');

    // Keep last TRUNCATION_BUFFER characters
    contentBufferRef.current = contentBufferRef.current.slice(-TRUNCATION_BUFFER) + chunk;

    // Notify user via state (optional)
    setState(prev => ({
      ...prev,
      error: 'Response too long - truncated to last 10,000 characters',
    }));
  } else {
    contentBufferRef.current += chunk;

    // NEW: Warn at 50% threshold
    if (newLength > WARNING_THRESHOLD && contentBufferRef.current.length <= WARNING_THRESHOLD) {
      console.warn(`[useStreamingChat] Content buffer approaching limit: ${newLength} / ${MAX_CONTENT_LENGTH} chars`);
    }
  }

  isThinkingRef.current = false;
  needsFlushRef.current = true;
},
```

**User Notification**: Show toast when truncation occurs

---

#### 3.2 Adaptive Throttling for Fast Streams (2 hours)
**Impact**: Medium | **Effort**: Moderate | **Priority**: MEDIUM

**File**: `/src/hooks/chat/useStreamingChat.ts:20-21`

**Changes**:
```typescript
// Adaptive flush interval based on chunk velocity
const MIN_FLUSH_INTERVAL_MS = 33;  // 30fps (very fast streams)
const MAX_FLUSH_INTERVAL_MS = 100; // 10fps (slow streams)
const DEFAULT_FLUSH_INTERVAL_MS = 50; // 20fps (default)

// Track chunk velocity
const chunkVelocityRef = useRef<number[]>([]);
const lastChunkTimeRef = useRef<number>(Date.now());

// Calculate optimal flush interval based on chunk velocity
const calculateFlushInterval = useCallback((): number => {
  if (chunkVelocityRef.current.length < 5) {
    return DEFAULT_FLUSH_INTERVAL_MS;
  }

  // Average chunks per second over last 5 chunks
  const avgVelocity = chunkVelocityRef.current.reduce((a, b) => a + b, 0) / chunkVelocityRef.current.length;

  // If receiving >20 chunks/sec, reduce flush frequency to 30fps
  if (avgVelocity > 20) {
    return MIN_FLUSH_INTERVAL_MS;
  }

  // If receiving <5 chunks/sec, increase flush frequency to 10fps
  if (avgVelocity < 5) {
    return MAX_FLUSH_INTERVAL_MS;
  }

  return DEFAULT_FLUSH_INTERVAL_MS;
}, []);

// Update startFlushing to use adaptive interval
const startFlushing = useCallback(() => {
  if (flushIntervalRef.current) return;

  const interval = calculateFlushInterval();
  flushIntervalRef.current = setInterval(flushBufferToState, interval);

  // Re-calculate interval every 2 seconds
  const adaptiveIntervalRef = setInterval(() => {
    if (flushIntervalRef.current) {
      clearInterval(flushIntervalRef.current);
      const newInterval = calculateFlushInterval();
      flushIntervalRef.current = setInterval(flushBufferToState, newInterval);
    }
  }, 2000);

  // Store for cleanup
  (flushIntervalRef as any).adaptive = adaptiveIntervalRef;
}, [flushBufferToState, calculateFlushInterval]);
```

---

#### 3.3 Markdown Memoization (1 hour)
**Impact**: Medium | **Effort**: Easy | **Priority**: MEDIUM

**File**: `/src/components/brainstorming/chat/StreamingText.tsx:41-45`

**Changes**:
```typescript
import { useMemo } from 'react';

// Inside StreamingText component:
const memoizedMarkdown = useMemo(() => {
  if (!renderMarkdown || isStreaming) return null;

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none">
      <ReactMarkdown>{text}</ReactMarkdown>
    </div>
  );
}, [text, renderMarkdown, isStreaming]);

// In render:
return (
  <div className={cn('streaming-text relative', className)}>
    {isStreaming ? (
      <span className="whitespace-pre-wrap">{text}</span>
    ) : memoizedMarkdown ? (
      memoizedMarkdown
    ) : (
      <span className="whitespace-pre-wrap">{text}</span>
    )}
    {/* Cursor */}
  </div>
);
```

**Benefit**: Prevents re-parsing markdown on every parent re-render

---

#### 3.4 Edge Case Handling (8 hours total)

**3.4.1 Stream Interruption (Network Drops)** - 2 hours

**Implementation**: Use `useSSEConnection` hook to auto-retry (already covered in Phase 2)

**Additional**: Save partial response to IndexedDB for recovery

```typescript
// In useStreamingChat.ts - add to onError callback:
onError: (error) => {
  // Save partial response before erroring
  if (contentBufferRef.current.length > 0) {
    const partialResponse = {
      chatId: streamOptions.chatId,
      content: contentBufferRef.current,
      timestamp: Date.now(),
      error: error,
    };

    // Save to localStorage for recovery
    localStorage.setItem('partial-stream-response', JSON.stringify(partialResponse));

    console.log('[useStreamingChat] Saved partial response:', partialResponse);
  }

  // ... existing error handling ...
},
```

**Recovery UI**: Show "Recover Last Response" button in chat if partial response exists

---

**3.4.2 Malformed Markdown** - 1 hour

**File**: `/src/components/brainstorming/chat/MessageBubble.tsx`

**Changes**: Add error boundary around ReactMarkdown

```typescript
import { ErrorBoundary } from 'react-error-boundary';

// Fallback component for markdown errors
function MarkdownErrorFallback({ error, content }: { error: Error; content: string }) {
  return (
    <div className="border border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-950/30 rounded p-3">
      <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-2">
        ⚠️ Could not render markdown. Displaying as plain text:
      </p>
      <pre className="whitespace-pre-wrap text-xs font-mono">{content}</pre>
    </div>
  );
}

// In MessageBubble render:
<ErrorBoundary
  FallbackComponent={({ error }) => (
    <MarkdownErrorFallback error={error} content={content} />
  )}
  resetKeys={[content]}
>
  <ReactMarkdown>{content}</ReactMarkdown>
</ErrorBoundary>
```

---

**3.4.3 Browser Tab Backgrounding** - 2 hours

**File**: `/src/hooks/chat/useStreamingChat.ts`

**Changes**: Reduce flush frequency when tab is hidden

```typescript
// Add visibility change listener
useEffect(() => {
  const handleVisibilityChange = () => {
    if (document.hidden) {
      // Tab backgrounded - reduce flush frequency to save battery
      console.log('[useStreamingChat] Tab backgrounded, reducing flush frequency');

      if (flushIntervalRef.current) {
        clearInterval(flushIntervalRef.current);
        flushIntervalRef.current = setInterval(flushBufferToState, 200); // 5fps
      }
    } else {
      // Tab foregrounded - restore normal frequency
      console.log('[useStreamingChat] Tab foregrounded, restoring flush frequency');

      if (flushIntervalRef.current) {
        clearInterval(flushIntervalRef.current);
        flushIntervalRef.current = setInterval(flushBufferToState, FLUSH_INTERVAL_MS);
      }
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, [flushBufferToState]);
```

---

**3.4.4 Component Unmounting During Stream** - 1 hour

**Already handled** in existing code (`useEffect` cleanup in lines 138-143)

**Enhancement**: Save partial response to localStorage before unmounting

---

**3.4.5 Empty or Very Short Responses** - 1 hour

**File**: `/src/hooks/chat/useStreamingChat.ts:192-204`

**Changes**:
```typescript
onComplete: (content, reasoning) => {
  console.log('[useStreamingChat] Stream complete:', content.length, 'chars');

  // NEW: Minimum display time for "Thinking" indicator (prevent flicker)
  const MIN_THINKING_TIME_MS = 500; // Show thinking for at least 500ms
  const elapsedTime = Date.now() - startTimeRef.current;

  const finalizeCompletion = () => {
    stopTimer();
    stopFlushing();

    setState(prev => ({
      ...prev,
      isStreaming: false,
      isThinking: false,
      contentText: content,
    }));

    onStreamCompleteRef.current?.(content);
    resolve(content);
  };

  // If response came too quickly, delay completion to prevent flicker
  if (elapsedTime < MIN_THINKING_TIME_MS) {
    setTimeout(finalizeCompletion, MIN_THINKING_TIME_MS - elapsedTime);
  } else {
    finalizeCompletion();
  }
},
```

---

**3.4.6 Very Long Responses (>50k chars)** - 1 hour

**Already covered** in 3.1 Memory Management

**Additional**: Add visual progress indicator

```typescript
// In StreamingText.tsx - add character count display for long responses
{text.length > 10000 && (
  <div className="text-xs text-muted-foreground mt-2">
    {(text.length / 1000).toFixed(1)}k characters
    {text.length > WARNING_THRESHOLD && (
      <span className="text-yellow-600 dark:text-yellow-400 ml-2">
        ⚠️ Long response
      </span>
    )}
  </div>
)}
```

---

### PHASE 4: Testing & Validation (Week 3-4 - 10 hours)

#### 4.1 Unit Tests (4 hours)
- `useSSEConnection.test.ts` - Test retry logic, timeout detection, error classification
- `StreamingText.test.tsx` - Test cursor animations, markdown transitions, reduced motion
- `aiChatService.test.ts` - Test SSE parsing, batching, error handling

#### 4.2 Integration Tests (4 hours)
- Test full streaming flow (service → hook → component)
- Test reconnection scenarios (network failure → retry → success)
- Test memory limits (stream 100k+ chars, verify truncation)

#### 4.3 Manual Testing (2 hours)
- Test on slow 3G network (use Chrome DevTools throttling)
- Test tab backgrounding during stream
- Test accessibility with screen reader (NVDA/JAWS)
- Test reduced motion preferences

---

## Revised Implementation Sequence (Foundation First)

**WEEK 1: Foundation & Reliability (13 hours)**
1. TypeScript interfaces consolidation (1h)
2. useSSEConnection hook with retry logic (6h)
3. Update aiChatService.streamChatCompletion (3h)
4. Inline error message component (1h)
5. Recover button component (1h)
6. Debug mode enhancement (1h)

**WEEK 2: UX Polish (8 hours)**
1. Cursor animation refinement (1h)
2. Smooth transitions with AnimatePresence (2h)
3. Enhanced auto-scroll (3h)
4. ARIA live regions (2h)

**WEEK 3: Performance & Edge Cases (15 hours)**
1. Memory management for long responses (3h)
2. Adaptive throttling (2h)
3. Markdown memoization (1h)
4. Edge case handling (8h):
   - Stream interruption (covered by useSSEConnection)
   - Malformed markdown error boundary (1h)
   - Browser tab backgrounding (2h)
   - Component unmounting (already handled)
   - Empty/short responses (1h)
   - Very long responses (covered by memory management)
5. Progress indicator for long responses (1h)

**WEEK 4: Testing & Validation (10 hours)**
1. Unit tests (4h)
2. Integration tests (4h)
3. Manual testing (2h)

## Implementation Priority Matrix

| Enhancement | Impact | Effort | Priority | Week |
|-------------|--------|--------|----------|------|
| TypeScript Interfaces | HIGH | EASY | 1 | 1 |
| useSSEConnection Hook | HIGH | MODERATE | 2 | 1 |
| Update aiChatService | HIGH | MODERATE | 3 | 1 |
| Inline Error Messages | HIGH | EASY | 4 | 1 |
| Recover Button | HIGH | EASY | 5 | 1 |
| Memory Management | HIGH | MODERATE | 6 | 3 |
| Debug Mode | MEDIUM | EASY | 7 | 1 |
| Cursor Animation | MEDIUM | EASY | 8 | 2 |
| Smooth Transitions | HIGH | EASY | 9 | 2 |
| Enhanced Auto-Scroll | HIGH | MODERATE | 10 | 2 |
| ARIA Live Regions | MEDIUM | EASY | 11 | 2 |
| Adaptive Throttling | MEDIUM | MODERATE | 12 | 3 |
| Markdown Memoization | MEDIUM | EASY | 13 | 3 |
| Edge Cases | MEDIUM | MODERATE | 14 | 3 |
| Testing | HIGH | MODERATE | 15 | 4 |

---

## Code Quality Checklist

Before merging:
- [ ] All TypeScript types defined in `/src/types/streaming.ts`
- [ ] ESLint passes with no warnings
- [ ] All console.logs wrapped in `debugLog()` function
- [ ] ARIA attributes added to all streaming UI elements
- [ ] Framer Motion animations respect `prefers-reduced-motion`
- [ ] Memory limits enforced (100k char max)
- [ ] Timeout handling active (30s default)
- [ ] Retry logic with exponential backoff (3 attempts max)
- [ ] Error boundaries around markdown rendering
- [ ] Partial response recovery mechanism
- [ ] Unit tests cover all new hooks and utilities
- [ ] Integration tests validate full streaming flow
- [ ] Manual testing completed on slow networks

---

## Backward Compatibility Guarantee

All enhancements are **fully backward compatible**:

✅ **Existing API unchanged**: `streamChatCompletion()` signature preserved
✅ **Optional callbacks**: New callbacks are optional (onConnectionSuccess, etc.)
✅ **Default behavior preserved**: Works without `useSSEConnection` hook
✅ **No breaking changes**: Existing components continue to work
✅ **Progressive enhancement**: Features can be adopted incrementally

---

## Performance Benchmarks

### Before Enhancements
- **Render count per stream**: ~50-100 (optimized with memo)
- **Flush frequency**: 50ms (20fps)
- **Auto-scroll debounce**: 150ms
- **Memory usage**: Unbounded (risk of leak)
- **Connection reliability**: No retry (single point of failure)

### After Enhancements (Projected)
- **Render count per stream**: ~50-100 (maintained)
- **Flush frequency**: Adaptive 33-100ms (10-30fps based on velocity)
- **Auto-scroll debounce**: 150ms (maintained)
- **Memory usage**: Capped at 100k chars (automatic truncation)
- **Connection reliability**: 3 retry attempts with exponential backoff
- **Timeout protection**: 30s stall detection
- **Accessibility**: Full ARIA support

---

## Files to Create

1. `/src/types/streaming.ts` - TypeScript interfaces
2. `/src/hooks/chat/useSSEConnection.ts` - Connection manager hook
3. `/src/components/brainstorming/chat/RecoverResponseButton.tsx` - Recovery UI
4. `/src/hooks/usePrefersReducedMotion.ts` - Accessibility hook

## Files to Modify

1. `/src/services/aiChatService.ts` - Add connection callbacks, error classification
2. `/src/hooks/chat/useStreamingChat.ts` - Integrate useSSEConnection, memory management (100k limit)
3. `/src/components/brainstorming/chat/StreamingText.tsx` - Cursor animation, transitions
4. `/src/components/brainstorming/chat/MessageList.tsx` - Enhanced auto-scroll, ARIA, RecoverResponseButton
5. `/src/components/brainstorming/chat/MessageBubble.tsx` - Inline error messages, error boundary, ARIA labels

---

## Next Steps

1. **Review this plan** with stakeholders
2. **Clarify priorities** - Which week 1 items to start with?
3. **Set up testing environment** - Slow network simulation, screen reader
4. **Create feature branch** - `feature/sse-streaming-enhancements`
5. **Begin Phase 1** - Quick wins (8 hours)

---

## User Decisions (Confirmed)

1. ✅ **Timeline**: Foundation first - Build reliability infrastructure before UX polish
2. ✅ **Memory Limits**: 100k character hard limit with truncation to last 10k chars
3. ✅ **User Feedback**: Inline error messages in chat (no banner or toast)
4. ✅ **Partial Recovery**: Show "Recover" button (manual recovery, not auto)
5. ⏳ **Retry Strategy**: 3 attempts with exponential backoff (1s, 2s, 4s) - pending confirmation
6. ⏳ **Testing Priority**: All types important - unit/integration/manual in parallel

---

*Plan created: 2025-11-27*
*Estimated completion: 3-4 weeks (1 developer) or 2 weeks (2 developers)*
*Risk: Low | Complexity: Moderate | Impact: High*
