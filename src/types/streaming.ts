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
