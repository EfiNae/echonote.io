// GPT-5 Mini Streaming Service with Reasoning Support
// Uses OpenAI Responses API for streaming reasoning summaries

import { corsHeaders } from '../utils/corsHeaders.ts';

// Types for streaming reasoning responses
export interface ReasoningStep {
  id: string;
  title: string;
  description?: string;
  resultCount?: number;
}

export interface StreamingChunk {
  type: 'reasoning' | 'content' | 'done' | 'error';
  data: string;
  step?: ReasoningStep;
}

// Parse SSE data from OpenAI streaming response
function parseSSEData(line: string): any | null {
  if (!line.startsWith('data: ')) return null;
  const data = line.slice(6);
  if (data === '[DONE]') return { done: true };
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

// Get streaming chat completion with reasoning from GPT-5 mini
export async function getStreamingReasoningCompletion(
  messages: any[],
  options: {
    reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high';
    onReasoningChunk?: (chunk: string) => void;
    onContentChunk?: (chunk: string) => void;
    onReasoningStep?: (step: ReasoningStep) => void;
  } = {}
): Promise<{ content: string; reasoning: string; steps: ReasoningStep[] }> {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    console.error('OPENAI_API_KEY is missing in environment variables');
    throw new Error('Missing OpenAI API key in environment');
  }

  const { reasoningEffort = 'medium', onReasoningChunk, onContentChunk, onReasoningStep } = options;

  console.log(`[GPT5Streaming] Starting streaming completion with reasoning effort: ${reasoningEffort}`);
  console.log(`[GPT5Streaming] Message count: ${messages.length}`);

  // Build request for Chat Completions API with streaming
  // Note: The Responses API is newer but Chat Completions still works with GPT-5
  const requestBody = {
    model: 'gpt-5-mini-2025-08-07',
    messages: messages,
    stream: true,
    max_completion_tokens: 16000,
    // GPT-5 reasoning is controlled via reasoning_effort parameter
    reasoning_effort: reasoningEffort,
  };

  console.log('[GPT5Streaming] Sending request to OpenAI API...');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openAIKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[GPT5Streaming] OpenAI API error:', response.status, errorText);
    throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
  }

  if (!response.body) {
    throw new Error('No response body from OpenAI API');
  }

  // Process the stream
  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let fullContent = '';
  let fullReasoning = '';
  const steps: ReasoningStep[] = [];
  let currentStepContent = '';
  let stepCounter = 0;
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep incomplete line in buffer

      for (const line of lines) {
        if (!line.trim()) continue;

        const parsed = parseSSEData(line);
        if (!parsed) continue;

        if (parsed.done) {
          console.log('[GPT5Streaming] Stream complete');
          break;
        }

        // Handle different response structures
        const choice = parsed.choices?.[0];
        if (!choice) continue;

        const delta = choice.delta;
        if (!delta) continue;

        // Check for reasoning content (GPT-5 specific)
        // GPT-5 may include reasoning in a special field or as part of content with markers
        if (delta.reasoning_content) {
          const reasoningChunk = delta.reasoning_content;
          fullReasoning += reasoningChunk;

          // Accumulate for step detection
          currentStepContent += reasoningChunk;

          // Detect step boundaries (look for numbered patterns or newlines with context)
          if (currentStepContent.includes('\n') && currentStepContent.length > 20) {
            const stepLines = currentStepContent.split('\n').filter(l => l.trim());
            for (const stepLine of stepLines) {
              if (stepLine.trim()) {
                stepCounter++;
                const step: ReasoningStep = {
                  id: `step-${stepCounter}`,
                  title: stepLine.substring(0, 100).trim(),
                  description: stepLine.length > 100 ? stepLine : undefined,
                };
                steps.push(step);
                onReasoningStep?.(step);
              }
            }
            currentStepContent = '';
          }

          onReasoningChunk?.(reasoningChunk);
        }

        // Handle regular content
        if (delta.content) {
          const contentChunk = delta.content;
          fullContent += contentChunk;
          onContentChunk?.(contentChunk);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  // Process any remaining reasoning content
  if (currentStepContent.trim()) {
    stepCounter++;
    const step: ReasoningStep = {
      id: `step-${stepCounter}`,
      title: currentStepContent.substring(0, 100).trim(),
      description: currentStepContent.length > 100 ? currentStepContent : undefined,
    };
    steps.push(step);
    onReasoningStep?.(step);
  }

  console.log(`[GPT5Streaming] Completed. Content: ${fullContent.length} chars, Reasoning: ${fullReasoning.length} chars, Steps: ${steps.length}`);

  return {
    content: fullContent,
    reasoning: fullReasoning,
    steps,
  };
}

// Create a streaming response for the edge function
export function createStreamingResponse(
  messages: any[],
  options: {
    reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high';
    persona?: string;
  } = {}
): Response {
  const { reasoningEffort = 'medium', persona } = options;
  const isCodeTester = persona === 'code_tester';

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      const sendEvent = (type: string, data: any) => {
        const event = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(event));
      };

      try {
        const openAIKey = Deno.env.get('OPENAI_API_KEY');
        if (!openAIKey) {
          sendEvent('error', { message: 'Missing OpenAI API key' });
          controller.close();
          return;
        }

        // Select model based on persona
        const model = isCodeTester ? 'gpt-5-mini-2025-08-07' : 'gpt-4o-mini';

        // Send initial event
        sendEvent('start', { model, reasoningEffort: isCodeTester ? reasoningEffort : undefined });

        const requestBody = {
          model,
          messages: messages,
          stream: true,
          max_completion_tokens: 16000,
          // Only include reasoning_effort for code_tester
          ...(isCodeTester && reasoningEffort ? { reasoning_effort: reasoningEffort } : {})
        };

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openAIKey}`,
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          const errorText = await response.text();
          sendEvent('error', { message: `OpenAI API error: ${response.status}`, details: errorText });
          controller.close();
          return;
        }

        if (!response.body) {
          sendEvent('error', { message: 'No response body' });
          controller.close();
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let stepCounter = 0;

        // State for parsing [THINKING] blocks
        let fullText = '';
        let isInThinkingBlock = false;
        let currentStep = '';
        let thinkingBuffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.trim() || !line.startsWith('data: ')) continue;

            const data = line.slice(6);
            if (data === '[DONE]') {
              sendEvent('done', { complete: true });
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              const choice = parsed.choices?.[0];
              if (!choice?.delta) continue;

              // Forward reasoning content (for o1 models if they ever send it)
              if (choice.delta.reasoning_content) {
                sendEvent('reasoning', {
                  text: choice.delta.reasoning_content,
                  stepId: `step-${++stepCounter}`
                });
              }

              // Parse content for [THINKING] blocks (only for code_tester)
              if (choice.delta.content) {
                const chunk = choice.delta.content;
                fullText += chunk;

                // Only parse [THINKING] blocks for code_tester persona
                if (isCodeTester) {
                  // Detect [THINKING] block start
                  if (fullText.includes('[THINKING]') && !isInThinkingBlock) {
                    isInThinkingBlock = true;
                    thinkingBuffer = fullText.split('[THINKING]')[1] || '';
                    console.log('[THINKING PARSER] Entered thinking block');
                    continue; // Don't send this chunk as content yet
                  }

                  // Inside [THINKING] block - accumulate and parse steps
                  if (isInThinkingBlock) {
                    thinkingBuffer += chunk;

                    // Check for end of thinking block
                    if (thinkingBuffer.includes('[/THINKING]')) {
                      const thinkingContent = thinkingBuffer.split('[/THINKING]')[0];
                      const remainingContent = thinkingBuffer.split('[/THINKING]')[1] || '';

                      // Parse steps from thinking content
                      const stepRegex = /Step\s+\d+:\s*([^\n]+)/g;
                      let match;
                      let localStepCounter = 0;

                      while ((match = stepRegex.exec(thinkingContent)) !== null) {
                        const stepText = match[1].trim();
                        sendEvent('reasoning', {
                          text: stepText,
                          stepId: `step-${++localStepCounter}`
                        });
                        console.log(`[THINKING PARSER] Parsed step ${localStepCounter}: ${stepText.substring(0, 50)}...`);
                      }

                      isInThinkingBlock = false;
                      stepCounter = localStepCounter;

                      // Send remaining content after [/THINKING]
                      if (remainingContent.trim()) {
                        sendEvent('content', { text: remainingContent });
                      }
                      console.log('[THINKING PARSER] Exited thinking block');
                    }
                    // Still inside thinking block, don't send as content
                    continue;
                  }

                  // Regular content (not in thinking block)
                  if (!isInThinkingBlock && !fullText.includes('[THINKING]')) {
                    sendEvent('content', { text: chunk });
                  }
                } else {
                  // For non-code_tester personas, send all content directly
                  sendEvent('content', { text: chunk });
                }
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }

        reader.releaseLock();
        sendEvent('done', { complete: true });
        controller.close();

      } catch (error) {
        sendEvent('error', { message: error.message });
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

// Non-streaming version that still captures reasoning
export async function getReasoningCompletion(
  messages: any[],
  reasoningEffort: 'minimal' | 'low' | 'medium' | 'high' = 'medium'
): Promise<{ content: string; reasoning: string; steps: ReasoningStep[] }> {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');

  if (!openAIKey) {
    throw new Error('Missing OpenAI API key in environment');
  }

  console.log(`[GPT5NonStreaming] Getting completion with reasoning effort: ${reasoningEffort}`);

  const requestBody = {
    model: 'gpt-5-mini-2025-08-07',
    messages: messages,
    max_completion_tokens: 16000,
    reasoning_effort: reasoningEffort,
  };

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openAIKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[GPT5NonStreaming] API error:', response.status, errorText);
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  const choice = data.choices?.[0];

  if (!choice?.message) {
    throw new Error('Invalid response from OpenAI API');
  }

  const content = choice.message.content || '';
  const reasoning = choice.message.reasoning_content || '';

  // Parse reasoning into steps
  const steps: ReasoningStep[] = [];
  if (reasoning) {
    const stepLines = reasoning.split('\n').filter((l: string) => l.trim());
    stepLines.forEach((line: string, idx: number) => {
      steps.push({
        id: `step-${idx + 1}`,
        title: line.substring(0, 100).trim(),
        description: line.length > 100 ? line : undefined,
      });
    });
  }

  console.log(`[GPT5NonStreaming] Complete. Content: ${content.length} chars, Steps: ${steps.length}`);

  return { content, reasoning, steps };
}
