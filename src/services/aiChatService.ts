import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { ChatMessage } from '@/hooks/chat/types';
import { PersonaType, DEFAULT_PERSONA } from '@/types/personas';

// Debug mode - enable via localStorage.setItem('DEBUG_STREAMING', 'true')
const DEBUG_STREAMING = typeof window !== 'undefined' &&
  localStorage.getItem('DEBUG_STREAMING') === 'true';

/**
 * Enhanced logging function for debugging streaming
 * Enable with: localStorage.setItem('DEBUG_STREAMING', 'true')
 * Disable with: localStorage.removeItem('DEBUG_STREAMING')
 */
function debugLog(category: string, ...args: any[]) {
  if (DEBUG_STREAMING) {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    console.log(`[${timestamp}] [${category}]`, ...args);
  }
}

// Streaming response types
export interface StreamingCallbacks {
  onReasoningChunk?: (chunk: string, stepId?: string) => void;
  onContentChunk?: (chunk: string) => void;
  onComplete?: (content: string, reasoning: string) => void;
  onError?: (error: string) => void;

  // NEW: Connection lifecycle callbacks for retry/timeout handling
  onConnectionSuccess?: () => void;
  onChunkReceived?: () => void; // For timeout reset
  onStreamTimeout?: () => void;
}

export interface StreamingOptions {
  chatId?: string;
  noteIds?: string[];
  metaSummaryIds?: string[];
  persona?: PersonaType;
  reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high';
  enableWebSearch?: boolean;
}

/**
 * Service for handling AI chat completions via the edge function
 */
export const aiChatService = {
  /**
   * Get AI response from the edge function
   */
  getChatCompletion: async (
    messages: ChatMessage[],
    options: {
      chatId?: string;
      noteIds?: string[];
      metaSummaryIds?: string[];
      isFirstMessage?: boolean;
      contextAlreadySent?: boolean;
      enableWebSearch?: boolean;
      persona?: PersonaType;
    }
  ) => {
    try {
      console.log(`[aiChatService] Calling AI with ${messages.length} context messages`);
      console.log(`[aiChatService] Using persona: ${options.persona || DEFAULT_PERSONA}`);

      // Count system messages containing note content specifically
      const noteContentMessages = messages.filter(msg => 
        msg.role === 'system' && 
        msg.content && 
        (msg.content.includes('Note "') || 
         msg.content.includes('Meta-summary "'))
      );
      
      console.log(`[aiChatService] Note/Meta-summary content messages: ${noteContentMessages.length}`);
      
      // Log detailed info about attached notes and meta-summaries
      if (options.noteIds?.length) {
        console.log(`[aiChatService] Sending ${options.noteIds.length} note IDs to AI: ${options.noteIds.join(', ')}`);
      }
      
      if (options.metaSummaryIds?.length) {
        console.log(`[aiChatService] Sending ${options.metaSummaryIds.length} meta-summary IDs to AI: ${options.metaSummaryIds.join(', ')}`);
      }
      
      // Filter visible messages for the API request, but ensure note content is included
      const contextMessages = messages.map(msg => {
        // For system messages with note content, make sure they're included even if marked hidden
        const isNoteOrMetaSummaryMsg = msg.role === 'system' && 
                                      msg.content && 
                                      (msg.content.includes('Note "') || 
                                       msg.content.includes('Meta-summary "'));
                                       
        // Only include the message if it's not hidden or if it's a note/meta-summary content message
        if (!msg.isHidden || isNoteOrMetaSummaryMsg) {
          return {
            role: msg.role,
            content: msg.content
          };
        }
        return null;
      }).filter(Boolean); // Remove any null values
      
      console.log('[aiChatService] Invoking chat-completion edge function');
      const startTime = Date.now();
      
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: {
          messages: contextMessages,
          chatId: options.chatId,
          noteIds: options.noteIds || [],
          metaSummaryIds: options.metaSummaryIds || [],
          isFirstMessage: options.isFirstMessage,
          contextAlreadySent: options.contextAlreadySent,
          enableWebSearch: options.enableWebSearch,
          persona: options.persona || DEFAULT_PERSONA
        }
      });
      
      const endTime = Date.now();
      console.log(`[aiChatService] Edge function call completed in ${endTime - startTime}ms`);
      
      if (error) {
        console.error('[aiChatService] Error calling chat-completion:', error);
        console.error('[aiChatService] Error details:', JSON.stringify(error));
        
        toast({
          title: 'Error',
          description: 'Failed to get AI response. Please try again.',
          variant: 'destructive',
        });
        throw new Error(`Failed to call AI service: ${error.message}`);
      }
      
      if (!data || !data.response) {
        console.error('[aiChatService] Invalid response format from AI assistant:', data);
        toast({
          title: 'Error',
          description: 'Received invalid response format. Please try again.',
          variant: 'destructive',
        });
        throw new Error('Invalid response format from AI assistant');
      }
      
      console.log(`[aiChatService] Received AI response with ${data.response.length} characters`);
      return { 
        response: data.response,
        webSearchUsed: data.webSearchUsed
      };
    } catch (error) {
      console.error('[aiChatService] Error in aiChatService.getChatCompletion:', error);
      throw error; // Re-throw to allow for proper error handling upstream
    }
  },
  
  /**
   * Get initial AI response for a new chat
   */
  getInitialResponse: async (message: string): Promise<string> => {
    try {
      console.log('[aiChatService] Getting initial AI response for new chat');
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { messages: [{ role: 'user', content: message }] }
      });

      if (error) {
        console.error('[aiChatService] Error calling AI assistant for initial response:', error);
        return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
      }

      return data.response;
    } catch (error) {
      console.error('[aiChatService] Error getting initial AI response:', error);
      return "Hi! I'd be happy to help with your brainstorming. What would you like to explore with this idea?";
    }
  },

  /**
   * Stream AI response with reasoning display (for GPT-5 mini / code_tester persona)
   * Returns an AbortController to cancel the stream if needed
   */
  streamChatCompletion: async (
    messages: ChatMessage[],
    options: StreamingOptions,
    callbacks: StreamingCallbacks
  ): Promise<AbortController> => {
    const abortController = new AbortController();

    try {
      debugLog('aiChatService', `Starting streaming with ${messages.length} messages`);
      debugLog('aiChatService', `Streaming persona: ${options.persona || 'code_tester'}`);
      debugLog('aiChatService', `Reasoning effort: ${options.reasoningEffort || 'medium'}`);

      // Get the session for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Format messages for the API
      const contextMessages = messages.map(msg => {
        const isNoteOrMetaSummaryMsg = msg.role === 'system' &&
          msg.content &&
          (msg.content.includes('Note "') ||
            msg.content.includes('Meta-summary "'));

        if (!msg.isHidden || isNoteOrMetaSummaryMsg) {
          return {
            role: msg.role,
            content: msg.content
          };
        }
        return null;
      }).filter(Boolean);

      // Build the request URL
      const functionUrl = `${SUPABASE_URL}/functions/v1/chat-completion`;

      debugLog('aiChatService', 'Making streaming request to:', functionUrl);

      // Make the streaming request
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          messages: contextMessages,
          chatId: options.chatId,
          noteIds: options.noteIds || [],
          metaSummaryIds: options.metaSummaryIds || [],
          persona: options.persona || 'code_tester',
          stream: true,
          reasoningEffort: options.reasoningEffort || 'medium',
          enableWebSearch: options.enableWebSearch,
        }),
        signal: abortController.signal,
      });

      // Handle non-200 responses for retry logic
      if (!response.ok) {
        const errorText = await response.text();
        const error = new Error(`API error: ${response.status} - ${errorText}`);
        (error as any).response = response; // Attach response for error classification
        throw error;
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      // Signal successful connection
      callbacks.onConnectionSuccess?.();

      // Process the stream with chunk batching for performance
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullReasoning = '';
      let fullContent = '';

      // Batching buffers and timer
      let reasoningBuffer = '';
      let contentBuffer = '';
      let currentStepId: string | null = null;
      let bufferTimeout: NodeJS.Timeout | null = null;
      const BATCH_INTERVAL_MS = 16; // ~60fps, reduces updates from 500+/sec to ~60/sec

      const flushBuffers = () => {
        if (reasoningBuffer) {
          callbacks.onReasoningChunk?.(reasoningBuffer, currentStepId);
          reasoningBuffer = '';
        }
        if (contentBuffer) {
          callbacks.onContentChunk?.(contentBuffer);
          contentBuffer = '';
        }
        bufferTimeout = null;
      };

      const scheduleFlush = () => {
        if (!bufferTimeout) {
          bufferTimeout = setTimeout(flushBuffers, BATCH_INTERVAL_MS);
        }
      };

      const processStream = async () => {
        debugLog('SSE', '=== processStream START ===');
        let rawChunkCount = 0;
        let reasoningChunkCount = 0;
        let contentChunkCount = 0;

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              console.log('[aiChatService] reader.read() returned done=true');
              break;
            }

            // Reset timeout on each chunk received
            callbacks.onChunkReceived?.();

            rawChunkCount++;
            const decoded = decoder.decode(value, { stream: true });
            buffer += decoded;

            // Raw chunk logging removed for cleaner output

            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (!line.trim()) continue;

              // Skip event type lines (no logging needed)
              if (line.startsWith('event: ')) {
                continue;
              }

              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  continue;
                }

                try {
                  const parsed = JSON.parse(data);

                  if (parsed.type === 'reasoning' || (parsed.text && parsed.stepId)) {
                    // Reasoning chunk - buffer it
                    reasoningChunkCount++;
                    const chunk = parsed.text || '';
                    fullReasoning += chunk;
                    reasoningBuffer += chunk;
                    currentStepId = parsed.stepId || null;
                    scheduleFlush();
                  } else if (parsed.type === 'content' || (parsed.text && !parsed.stepId)) {
                    // Content chunk - buffer it
                    contentChunkCount++;
                    const chunk = parsed.text || '';
                    fullContent += chunk;
                    contentBuffer += chunk;
                    scheduleFlush();
                  } else if (parsed.type === 'done' || parsed.complete) {
                    // Stream complete
                  } else if (parsed.type === 'error') {
                    console.error('[aiChatService] Stream error:', parsed.message);
                    throw new Error(parsed.message || 'Stream error');
                  }
                  // Silently ignore 'start' and unknown event types
                } catch (parseError) {
                  // Skip malformed JSON
                  console.warn('[aiChatService] Parse error:', parseError, 'Data:', data.substring(0, 100));
                }
              }
            }
          }

          debugLog('SSE', '=== processStream COMPLETE ===');
          debugLog('Performance', 'Stream stats:', {
            rawChunkCount,
            reasoningChunkCount,
            contentChunkCount,
            finalContentLength: fullContent.length,
            finalReasoningLength: fullReasoning.length
          });

          // Flush any remaining buffered content
          if (bufferTimeout) {
            clearTimeout(bufferTimeout);
            flushBuffers();
          }

          reader.releaseLock();
          callbacks.onComplete?.(fullContent, fullReasoning);

        } catch (error: any) {
          if (error.name === 'AbortError') {
            console.log('[aiChatService] Stream aborted');
            if (bufferTimeout) {
              clearTimeout(bufferTimeout);
              bufferTimeout = null;
            }
            return;
          }

          // Attach response to error for classification
          if (response) {
            (error as any).response = response;
          }

          throw error;
        }
      };

      // Start processing in background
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
};
