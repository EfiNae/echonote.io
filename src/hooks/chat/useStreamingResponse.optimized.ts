import { useState, useCallback, useRef } from 'react';
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/integrations/supabase/client';

// Types for streaming reasoning responses
export interface ReasoningStep {
  id: string;
  title: string;
  description?: string;
  resultCount?: number;
  isExpanded?: boolean;
}

export interface StreamingState {
  isStreaming: boolean;
  isThinking: boolean;
  reasoningText: string;
  contentText: string;
  steps: ReasoningStep[];
  error: string | null;
  elapsedTime: number;
}

export interface UseStreamingResponseOptions {
  onReasoningChunk?: (chunk: string) => void;
  onContentChunk?: (chunk: string) => void;
  onStep?: (step: ReasoningStep) => void;
  onComplete?: (content: string, reasoning: string, steps: ReasoningStep[]) => void;
  onError?: (error: string) => void;
  showTimer?: boolean; // Optional timer display
}

export function useStreamingResponse(options: UseStreamingResponseOptions = {}) {
  const [state, setState] = useState<StreamingState>({
    isStreaming: false,
    isThinking: false,
    reasoningText: '',
    contentText: '',
    steps: [],
    error: null,
    elapsedTime: 0,
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // ✅ OPTIMIZATION: RAF throttling for smooth 60fps updates
  const rafIdRef = useRef<number | null>(null);
  const pendingContentRef = useRef<string>('');
  const pendingReasoningRef = useRef<string>('');

  // Start the elapsed time timer (optimized to 2s intervals)
  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      // Only update if timer is being shown
      if (options.showTimer !== false) {
        setState(prev => ({ ...prev, elapsedTime: elapsed }));
      }
    }, 2000); // ✅ OPTIMIZATION: Reduced from 1s to 2s
  }, [options.showTimer]);

  // Stop the timer
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // ✅ OPTIMIZATION: Cleanup RAF requests
  const cleanupRAF = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  // Reset state
  const reset = useCallback(() => {
    stopTimer();
    cleanupRAF();
    setState({
      isStreaming: false,
      isThinking: false,
      reasoningText: '',
      contentText: '',
      steps: [],
      error: null,
      elapsedTime: 0,
    });
  }, [stopTimer, cleanupRAF]);

  // Abort current stream
  const abort = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    stopTimer();
    cleanupRAF();
    setState(prev => ({ ...prev, isStreaming: false, isThinking: false }));
  }, [stopTimer, cleanupRAF]);

  // Stream a chat completion with reasoning
  const streamCompletion = useCallback(async (
    messages: Array<{ role: string; content: string }>,
    options: {
      chatId?: string;
      reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high';
      persona?: string;
    } = {}
  ) => {
    const { chatId, reasoningEffort = 'medium', persona = 'code_tester' } = options;

    // Reset and start
    reset();
    setState(prev => ({ ...prev, isStreaming: true, isThinking: true }));
    startTimer();

    // Create abort controller
    abortControllerRef.current = new AbortController();

    try {
      // Get the session for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Build the request URL
      const functionUrl = `${SUPABASE_URL}/functions/v1/chat-completion`;

      // Make the streaming request
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          messages,
          chatId,
          persona,
          stream: true,
          reasoningEffort,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      // Read the stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullReasoning = '';
      let fullContent = '';
      const allSteps: ReasoningStep[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;

          // Parse SSE format
          if (line.startsWith('event: ')) {
            // Event type line - we'll handle data in next iteration
            continue;
          }

          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);

              // Handle different event types
              if (parsed.type === 'start') {
                console.log('[Streaming] Started:', parsed);
              } else if (parsed.type === 'reasoning' || parsed.text && parsed.stepId) {
                // Reasoning chunk
                const reasoningChunk = parsed.text || '';
                fullReasoning += reasoningChunk;
                pendingReasoningRef.current = fullReasoning;

                // ✅ OPTIMIZATION: Throttle reasoning updates with RAF
                if (!rafIdRef.current) {
                  rafIdRef.current = requestAnimationFrame(() => {
                    setState(prev => ({
                      ...prev,
                      reasoningText: pendingReasoningRef.current,
                      isThinking: true,
                    }));
                    rafIdRef.current = null;
                  });
                }

                options.onReasoningChunk?.(reasoningChunk);

                // Create a step from the chunk
                if (parsed.stepId && reasoningChunk.trim()) {
                  const step: ReasoningStep = {
                    id: parsed.stepId,
                    title: reasoningChunk.trim().substring(0, 100),
                    description: reasoningChunk.length > 100 ? reasoningChunk : undefined,
                  };

                  // Check if step already exists
                  const existingIndex = allSteps.findIndex(s => s.id === step.id);
                  if (existingIndex >= 0) {
                    allSteps[existingIndex] = {
                      ...allSteps[existingIndex],
                      title: allSteps[existingIndex].title + reasoningChunk,
                    };
                  } else {
                    allSteps.push(step);
                    options.onStep?.(step);
                  }

                  setState(prev => ({ ...prev, steps: [...allSteps] }));
                }
              } else if (parsed.type === 'content' || (parsed.text && !parsed.stepId)) {
                // ✅ OPTIMIZATION: Content chunk - throttled with RAF
                const contentChunk = parsed.text || '';
                fullContent += contentChunk;
                pendingContentRef.current = fullContent;

                // Throttle updates to animation frames (~60fps max)
                if (!rafIdRef.current) {
                  rafIdRef.current = requestAnimationFrame(() => {
                    setState(prev => ({
                      ...prev,
                      contentText: pendingContentRef.current,
                      isThinking: false,
                    }));
                    rafIdRef.current = null;
                  });
                }

                options.onContentChunk?.(contentChunk);
              } else if (parsed.type === 'done' || parsed.complete) {
                console.log('[Streaming] Complete');
              } else if (parsed.type === 'error') {
                throw new Error(parsed.message || 'Stream error');
              }
            } catch (parseError) {
              // Skip malformed JSON
              console.warn('[Streaming] Parse error:', parseError);
            }
          }
        }
      }

      reader.releaseLock();

      // Complete - ensure final state is set
      cleanupRAF();
      stopTimer();
      setState(prev => ({
        ...prev,
        isStreaming: false,
        isThinking: false,
        reasoningText: fullReasoning,
        contentText: fullContent,
        steps: allSteps,
      }));

      options.onComplete?.(fullContent, fullReasoning, allSteps);

      return { content: fullContent, reasoning: fullReasoning, steps: allSteps };

    } catch (error: any) {
      stopTimer();
      cleanupRAF();

      if (error.name === 'AbortError') {
        console.log('[Streaming] Aborted');
        return null;
      }

      const errorMessage = error.message || 'Unknown error';
      setState(prev => ({
        ...prev,
        isStreaming: false,
        isThinking: false,
        error: errorMessage,
      }));

      options.onError?.(errorMessage);
      throw error;
    }
  }, [reset, startTimer, stopTimer, cleanupRAF, options]);

  return {
    ...state,
    streamCompletion,
    abort,
    reset,
  };
}
