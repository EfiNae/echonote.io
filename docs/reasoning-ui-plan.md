# Reasoning Model UI Implementation Plan

## Overview
Implement a professional "thinking" UI for **GPT-5 mini** reasoning model responses, displaying real-time streaming reasoning steps with collapsible nested structure, similar to ChatGPT's reasoning display.

## Status: Research Complete - Ready for Implementation

---

## Target Model: GPT-5 mini

### Why GPT-5 mini?
- **Cost-effective**: $0.25/M input, $2/M output tokens
- **Mandatory reasoning**: Built-in reasoning capabilities (successor to o4-mini)
- **Large context**: 400,000 tokens
- **Streaming support**: Real-time reasoning summaries via Responses API
- **Released**: August 7, 2025

### Reasoning Effort Levels
GPT-5 supports 4 reasoning levels:
- `minimal` - Fast responses, minimal thinking
- `low` - Light reasoning
- `medium` - Balanced (recommended default)
- `high` - Deep reasoning for complex tasks

---

## GPT-5 mini API Integration

### Responses API (Required for Reasoning Streaming)

**Endpoint:** OpenAI Responses API (NOT Chat Completions)

**Key Parameters:**
```typescript
{
  model: "gpt-5-mini",
  input: "user message",
  reasoning: {
    effort: "medium",      // minimal | low | medium | high
    summary: "detailed"    // auto | detailed (REQUIRED for summaries)
  },
  stream: true,
  max_output_tokens: 4096
}
```

### Streaming Events
When streaming, the API sends distinct event types:

```typescript
// Reasoning events
{ type: "reasoning", textDelta: "..." }           // Thinking content chunks
{ type: "response.reasoning_summary_text.delta" } // Summary text delta
{ type: "response.reasoning_summary_text.done" }  // Reasoning step complete

// Response events
{ type: "text-delta", textDelta: "..." }          // Final response chunks
```

### Response Structure (Non-streaming)
```typescript
{
  output: [
    {
      type: "reasoning",
      summary: [
        { text: "Step 1: Analyzed the query..." },
        { text: "Step 2: Found relevant chats..." }
      ]
    },
    {
      type: "message",
      content: "Here's what I found..."
    }
  ],
  usage: {
    completion_tokens_details: {
      reasoning_tokens: 150,
      audio_tokens: 0,
      accepted_prediction_tokens: 0
    }
  }
}
```

### Code Examples

**TypeScript (Vercel AI SDK):**
```typescript
import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';

const result = streamText({
  model: openai.responses('gpt-5-mini'),
  prompt: userMessage,
  providerOptions: {
    openai: {
      reasoningEffort: 'medium',
      reasoningSummary: 'detailed'
    }
  }
});

// Process streaming response
for await (const part of result.fullStream) {
  if (part.type === 'reasoning') {
    // Update reasoning panel with part.textDelta
    setReasoningText(prev => prev + part.textDelta);
  } else if (part.type === 'text-delta') {
    // Update response text
    setResponseText(prev => prev + part.textDelta);
  }
}
```

**Python (OpenAI SDK):**
```python
from openai import OpenAI

client = OpenAI()

response = client.responses.create(
    model="gpt-5-mini",
    input="Your question here",
    reasoning={"effort": "medium", "summary": "detailed"},
    stream=True
)

for event in response:
    if event.type == "reasoning":
        for summary in event.summary:
            print(f"Thinking: {summary.text}")
```

**Extracting Reasoning from Agent SDK:**
```python
from openai_agents import Agent, ModelSettings, Reasoning, Runner

agent = Agent(
    model="gpt-5-mini",
    model_settings=ModelSettings(
        reasoning=Reasoning(effort="medium", summary="detailed")
    )
)

result = await Runner.run(agent, "prompt")

# Extract reasoning summaries
for raw in result.raw_responses:
    for item in raw.output:
        if item.type == 'reasoning' and item.summary:
            for summary in item.summary:
                print(summary.text)  # "Step 1: ...", "Step 2: ..."
```

---

## Target UI Design

Based on the reference design, the UI should display:

```
┌─────────────────────────────────────────────────┐
│ ∧  2 steps                                      │
│ │                                               │
│ ├─ ⊙ Relevant chats              3 results  ∨  │
│ │                                               │
│ └─ • Architected interactive learning modules   │
│      for employee IT policy training.        ∨  │
└─────────────────────────────────────────────────┘
```

### Design Elements:
1. **Header row**: Chevron + "N steps" (collapsible)
2. **Nested items**: Each reasoning step as expandable row
3. **Step indicators**: Icons (⊙, •) with connecting lines
4. **Result counts**: "3 results" badge on right
5. **Individual expansion**: Each item can expand for details

### UI States:
- **Collapsed**: Shows "N steps" only
- **Expanded**: Shows all reasoning steps
- **Streaming**: Steps appear one-by-one with animation
- **Complete**: All steps visible, fully interactive

---

## Research Findings

### 1. 21st.dev Component Inspiration

#### A. AI Thinking Block Component
- Shimmer text effect for "Thinking..." label
- Auto-scrolling content panel with fade overlays
- Timer showing seconds elapsed
- Collapsible card with reasoning content
- Framer Motion animations

#### B. Reasoning Component (Exact Match)
```tsx
<Reasoning isStreaming={isStreaming}>
  <ReasoningTrigger>Show reasoning</ReasoningTrigger>
  <ReasoningContent>
    {reasoningText}
  </ReasoningContent>
</Reasoning>
```

Features:
- Auto-opens when streaming begins
- Auto-closes when streaming ends
- Smooth height animations
- Chevron indicator rotation
- ResizeObserver for dynamic content

#### C. Loader Components
- `text-shimmer` - Shimmer gradient on text
- `loading-dots` - Three dots animation
- `typing` - Bouncing dots
- `circular` - Spinner

### 2. Current Codebase Analysis

#### Message Flow:
```
User Action
    → useAIResponse hook
    → aiChatService.getChatCompletion()
    → Edge Function (chat-completion)
    → OpenAI API
    → Response returned to MessageBubble
```

#### Key Files to Modify:
- `src/components/brainstorming/chat/MessageBubble.tsx`
- `src/hooks/chat/useAIResponse.ts`
- `src/services/aiChatService.ts`
- `supabase/functions/chat-completion/handlers/chatHandler.ts`
- `supabase/functions/chat-completion/services/openaiService.ts`

---

## Component Architecture

### New Files Structure:
```
src/components/brainstorming/chat/
├── MessageBubble.tsx (modify)
├── reasoning/
│   ├── ReasoningSteps.tsx (NEW - main container)
│   ├── ReasoningStep.tsx (NEW - individual step)
│   ├── ReasoningHeader.tsx (NEW - "N steps" header)
│   └── index.ts
└── StreamingText.tsx (NEW)

src/hooks/chat/
├── useAIResponse.ts (modify for streaming)
├── useStreamingResponse.ts (NEW)
└── useReasoningState.ts (NEW)

src/services/
└── aiChatService.ts (modify - add Responses API)
```

### Component Interfaces:

**ReasoningSteps.tsx** (Main Container)
```tsx
interface ReasoningStepsProps {
  steps: ReasoningStep[];
  isStreaming: boolean;
  isExpanded: boolean;
  onToggle: () => void;
}

interface ReasoningStep {
  id: string;
  title: string;           // "Relevant chats"
  description?: string;    // "Architected interactive..."
  resultCount?: number;    // 3
  isExpanded: boolean;
  children?: ReasoningStep[];
}
```

**ReasoningHeader.tsx**
```tsx
interface ReasoningHeaderProps {
  stepCount: number;
  isExpanded: boolean;
  isStreaming: boolean;
  onToggle: () => void;
}

// Renders: "∧ 2 steps" with chevron animation
```

**ReasoningStep.tsx**
```tsx
interface ReasoningStepProps {
  step: ReasoningStep;
  isLast: boolean;
  depth: number;           // For nested indentation
  onToggle: (id: string) => void;
}

// Renders individual step with:
// - Connecting line (│)
// - Icon (⊙ or •)
// - Title text
// - Result count badge
// - Expand chevron
```

---

## Implementation Plan

### Phase 1: Backend - Responses API Integration

1. **Create new edge function endpoint** for GPT-5 mini streaming
   - Use OpenAI Responses API
   - Configure reasoning parameters
   - Return SSE stream

2. **Modify openaiService.ts**
   - Add `getStreamingReasoningCompletion()` function
   - Handle reasoning + response separation
   - Parse streaming events

3. **Update chatHandler.ts**
   - Add route for streaming reasoning requests
   - Handle model selection (GPT-5 mini vs others)

### Phase 2: Frontend - Streaming Infrastructure

4. **Create useStreamingResponse hook**
   - Fetch with ReadableStream
   - Parse SSE events
   - Separate reasoning from response content
   - Track streaming state

5. **Create useReasoningState hook**
   - Manage reasoning steps array
   - Track expansion states
   - Handle step animations

6. **Modify aiChatService.ts**
   - Add `streamChatCompletion()` method
   - Handle streaming fetch
   - Error handling for streams

### Phase 3: UI Components

7. **Create ReasoningSteps component**
   - Container with expand/collapse
   - Header with step count
   - Nested step structure

8. **Create ReasoningStep component**
   - Individual step rendering
   - Connecting lines
   - Expand/collapse animation
   - Result count badge

9. **Create ReasoningHeader component**
   - "N steps" display
   - Chevron rotation
   - Shimmer animation while streaming

10. **Create StreamingText component**
    - Progressive text reveal
    - Cursor animation

### Phase 4: Integration

11. **Modify MessageBubble.tsx**
    - Add ReasoningSteps above response
    - Connect streaming state
    - Handle loading states

12. **Update useAIResponse hook**
    - Add streaming mode option
    - Connect to useStreamingResponse
    - Manage reasoning + response state

### Phase 5: Polish & Testing

13. **Animations**
    - Step appear animation (fade + slide)
    - Line drawing animation
    - Smooth height transitions

14. **Accessibility**
    - ARIA labels for expand/collapse
    - Keyboard navigation
    - Screen reader support

15. **Testing**
    - Test with various step counts
    - Test streaming interruption
    - Test theme compatibility

---

## Design Specifications

### Visual Design (from reference)

**Colors:**
- Step header: `text-foreground` (dark gray/black)
- Step description: `text-muted-foreground`
- Connecting line: `border-muted` (light gray)
- Result count: `text-muted-foreground text-sm`
- Chevron: `text-muted-foreground`

**Typography:**
- Header: `text-sm font-normal`
- Step title: `text-sm`
- Description: `text-sm text-muted-foreground`
- Result count: `text-xs`

**Spacing:**
- Left padding for nesting: `pl-4` per level
- Gap between steps: `gap-1`
- Line height: `leading-relaxed`

**Icons:**
- Chevron up/down: `ChevronUp` / `ChevronDown` from lucide
- Step bullet: `•` character or small circle
- Category icon: `⊙` or custom icon

### Animations

**Step Appearance:**
```css
@keyframes stepAppear {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
/* Duration: 200ms, easing: ease-out */
```

**Chevron Rotation:**
```css
.chevron {
  transition: transform 150ms ease-out;
}
.expanded .chevron {
  transform: rotate(180deg);
}
```

**Height Collapse:**
```css
.content {
  transition: max-height 200ms ease-out, opacity 150ms ease-out;
  overflow: hidden;
}
```

---

## Dependencies

### Existing (no changes needed)
- `framer-motion` - Animations
- `lucide-react` - Icons
- `tailwindcss` - Styling

### Backend
- OpenAI SDK with Responses API support
- SSE streaming support in Deno

---

## API Migration Notes

### From Chat Completions to Responses API

**Current (Chat Completions):**
```typescript
const response = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [...],
  stream: false
});
```

**New (Responses API):**
```typescript
const response = await openai.responses.create({
  model: "gpt-5-mini",
  input: userMessage,
  reasoning: { effort: "medium", summary: "detailed" },
  stream: true
});
```

### Key Differences:
1. Use `input` instead of `messages` array
2. Add `reasoning` parameter
3. Response structure includes `output` array with typed items
4. Streaming events are different format

---

## References

- [OpenAI GPT-5 Reasoning Guide](https://platform.openai.com/docs/guides/reasoning)
- [GPT-5 Mini on OpenRouter](https://openrouter.ai/openai/gpt-5-mini)
- [Vercel AI SDK GPT-5 Guide](https://ai-sdk.dev/cookbook/guides/gpt-5)
- [Azure OpenAI Reasoning Models](https://learn.microsoft.com/en-us/azure/ai-foundry/openai/how-to/reasoning)
- [OpenAI Community: GPT-5 Reasoning Summaries](https://community.openai.com/t/how-to-get-reasoning-summary-using-gpt-5-mini-in-agent-sdk/1358227)
- 21st.dev: AI Thinking Block, Reasoning Component, Loader Library

---

*Last Updated: 2025-11-27*
*Status: Ready for Implementation*
