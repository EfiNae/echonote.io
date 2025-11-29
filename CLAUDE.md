# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**EchoNote** is an AI-powered voice note and brainstorming application built with React, TypeScript, Vite, and Supabase. It transcribes audio recordings using OpenAI Whisper, generates summaries with GPT-4o-mini, and provides AI-assisted brainstorming with contextual chat capabilities.

**Tech Stack**: Vite + React 18 + TypeScript + shadcn/ui + Tailwind CSS + Supabase + OpenAI APIs

## Commands

### Development
```bash
npm run dev          # Start development server (default: http://localhost:5173)
npm run build        # Production build
npm run build:dev    # Development build
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

### Supabase Local Development
```bash
supabase start       # Start local Supabase (requires Docker)
supabase stop        # Stop local Supabase
supabase db reset    # Reset local database
supabase functions serve <function-name>  # Test edge function locally
supabase functions deploy <function-name> # Deploy edge function
```

## Architecture

### Frontend Structure
```
/src
  /components
    /brainstorming  # Chat UI, sidebar, project management
    /dashboard      # Note cards, dialogs, dashboard components
    /layout         # Global header
    /mobile         # Mobile-specific navigation
    /shared         # Reusable components
    /ui             # shadcn/ui primitives (50+ components)
  /contexts         # React contexts (theme)
  /hooks            # Custom hooks organized by feature
    /audio          # Recording and audio-related hooks
    /brainstorming  # Chat and project hooks
    /chat           # Chat-specific hooks
  /integrations
    /supabase       # Supabase client and generated types
  /lib              # Utility libraries (cn, etc.)
  /pages            # Route components (minimal logic)
    /onboarding     # Onboarding flow
  /services         # API calls and business logic
    /cloudConvert   # CloudConvert integration
  /types            # TypeScript type definitions
  /utils            # Pure utility functions
```

### Key Architectural Patterns

**Service Layer**: All Supabase and API interactions are abstracted into service files (`/services/*`). Services handle:
- Database CRUD operations
- Edge function invocations
- Error handling and logging
- Business logic

**Core Services**:
- `noteService.ts` - Note CRUD, transcription, meta-summaries
- `brainstormingService.ts` - Chats, messages, note attachments (M2M via `chat_attached_notes`)
- `projectService.ts` - Project management
- `groupService.ts` - Note groups and notes-to-groups relationships
- `profileService.ts` - User profiles, preferences, onboarding
- `cloudConvertService.ts` - Audio format conversion

**State Management**:
- **React Query** (@tanstack/react-query) for server state (notes, chats, profiles)
- **React Context** for theme management
- **Custom hooks** for complex feature state (e.g., `useBrainstormingState`, `useDashboardActions`)

**Component Composition**:
- Pages are route components with minimal logic
- Components are presentational, receive data via props
- Hooks encapsulate complex logic and state
- Services handle data fetching and mutations

**Responsive Design**:
- `useIsMobile()` hook detects viewport width (<768px)
- Separate mobile/desktop components for complex features (Dashboard, Brainstorming)
- Mobile bottom navigation, desktop header navigation

### Data Flow

```
User Action → Hook → Service → Supabase/Edge Function → Database
                                       ↓
                              React Query Cache
                                       ↓
                                UI Auto-updates
```

### Supabase Backend

**Database Tables** (14 tables with Row Level Security):
- `profiles` - User profiles, preferences, onboarding state
- `notes` - Audio transcriptions and summaries
- `note_groups` - Note categorization/folders
- `notes_to_groups` - M2M: notes in groups
- `brainstorming_chats` - Chat sessions (uses M2M for note attachments, NOT note_ids array)
- `brainstorming_chat_messages` - Chat message history
- `brainstorming_projects` - Project/folder organization for chats
- `chat_attached_notes` - M2M: notes attached to chats
- `chat_attached_meta_summaries` - M2M: meta-summaries attached to chats
- `meta_summaries` - Combined summaries from multiple notes
- `system_prompts` - Configurable AI prompts
- `user_jobs` - CloudConvert job tracking
- `cloudconvert_quota` - API quota management
- `unified_chats` - View combining chats with project info

**Key Schema Patterns**:
- All tables use RLS (Row Level Security) with `auth.uid()` policies
- M2M relationships via junction tables (no arrays in main tables)
- Foreign keys with CASCADE deletes for data integrity
- Triggers for `updated_at` timestamps

**Edge Functions** (7 production functions - `/supabase/functions/`):
- `chat-completion` - AI chat with context from notes/meta-summaries
- `transcribe-audio` - Whisper transcription + GPT-4o-mini summarization
- `process-audio` - Large file handling (chunked processing)
- `generate-meta-summary` - Combines multiple note summaries
- `convert-audio` - CloudConvert integration for format conversion
- `check-job-status` - CloudConvert job status polling
- `check-cloudconvert-key` - Validate CloudConvert API key

**Edge Function Requirements**:
- Deno runtime
- CORS headers for cross-origin requests
- **All production functions require JWT verification** (`verify_jwt = true` in `supabase/config.toml`)
- Environment secrets: `OPENAI_API_KEY`, `CLOUDCONVERT_API_KEY`
- Test locally with `--no-verify-jwt` flag for development

## Core Features & Workflows

### 1. Note Creation & Transcription

**Recording Flow**:
1. User records audio via `useMediaRecorder` hook
2. Audio saved as chunks, combined to Blob
3. File sent to appropriate edge function based on size
4. Edge function invokes `transcribe-audio` (small files) or `process-audio` (large files)
5. OpenAI Whisper transcribes, GPT-4o-mini summarizes
6. Note saved to database with title, summary, transcript, RTL detection

**Upload Flow**:
1. User uploads audio file (via `useFileUpload` hook)
2. If not MP3, CloudConvert converts format
3. Same transcription/summarization pipeline as recording
4. Supports files up to 60MB

**RTL Language Support**: Hebrew, Arabic, Farsi, Urdu are detected and stored with `is_rtl` flag for proper text rendering.

### 2. Brainstorming (AI Chat)

**Context System**:
- Users attach notes or meta-summaries to chats
- Attached content is sent as context to `chat-completion` edge function
- GPT-4o-mini generates responses based on user message + context
- System prompts stored in database, configurable per chat

**Organization**:
- Chats organized into projects (folders)
- Projects can be renamed, deleted
- Chats can be renamed, deleted, moved between projects

### 3. Meta-Summaries

**Purpose**: Combine up to 3 note summaries into a unified overview

**Workflow**:
1. User selects 2-3 notes from dashboard
2. `generate-meta-summary` edge function called
3. GPT-4o-mini combines summaries
4. Meta-summary saved, can be attached to brainstorming chats

### 4. Authentication & Onboarding

**Auth**: Supabase Auth with email/password or Google OAuth

**Onboarding Flow**:
1. New users redirected to `/onboarding`
2. Multi-step wizard collects:
   - User type (student/professional)
   - Field of study/work
   - Topics of interest
   - AI preferences
3. Data stored in `profiles` table
4. `onboarding_completed` flag set to true
5. Redirect to dashboard

**Protected Routes**: `AuthGuard` component checks session and onboarding status.

## Important Implementation Details

### File Size Limits
- **Storage**: 60MB (configured in `supabase/config.toml` - `file_size_limit = "60MiB"`)
- **Upload**: 60MB max (validated in frontend + edge functions)
- **Direct processing**: Files <8MB processed directly via `transcribe-audio`
- **Chunked processing**: Files 8-60MB processed in chunks via `process-audio`

### Theme System
- Theme preload script in `main.tsx` prevents flash of unstyled content
- Custom `ThemeContext` manages light/dark/system preferences
- Tailwind dark mode uses class strategy
- Immediate DOM manipulation for fast theme switching

### TypeScript & Type Safety
- Supabase types auto-generated in `/src/integrations/supabase/types.ts`
- Import types from `@/integrations/supabase/types`
- Service methods have explicit return types
- Use `Database['public']['Tables']['table_name']['Row']` for entity types

### React Query Configuration
```javascript
{
  refetchOnWindowFocus: false,
  staleTime: 60000 // 1 minute
}
```

**Query Invalidation Pattern** (replaces `location.reload()`):
- After mutations, invalidate queries to trigger refetch
- Use `queryClient.invalidateQueries({ queryKey: ['notes'] })`
- Common query keys: `['notes']`, `['groups']`, `['profile']`, `['chats']`
- More granular: `['notes', selectedGroup]` for filtered queries
- Example in `AudioRecorder.tsx:73` and `useFileUpload.ts:184`

### Naming Conventions
- Components: `PascalCase` (e.g., `CreateNoteDialog.tsx`)
- Hooks: `camelCase` with `use` prefix (e.g., `useFileUpload.ts`)
- Services: `camelCase` files, named exports (e.g., `createNote`)
- Types: `PascalCase` (e.g., `UserProfile`, `Note`)

## Common Development Patterns

### Adding a New Feature
1. Define types in `/types` if needed
2. Create service methods in `/services`
3. Create custom hooks in `/hooks` for state management
4. Build UI components in `/components`
5. Add page component in `/pages` if new route
6. Use React Query for server state

### Working with Supabase
- Import client: `import { supabase } from '@/integrations/supabase/client'`
- **Always use service layer** for all database operations (never direct queries in components)
- Handle RLS policies for multi-tenant data (all policies use `auth.uid()`)
- Test edge functions locally with `supabase functions serve --no-verify-jwt`

**M2M Relationship Pattern**:
- Use junction tables, NOT arrays in main tables
- Example: `chat_attached_notes` table instead of `note_ids: string[]` in `brainstorming_chats`
- Benefits: referential integrity, better queries, proper CASCADE deletes
- Services handle M2M operations: `addNotesToBrainstormingChat`, `removeNoteFromChat`, `fetchChatNotes`

### Error Handling
- Services use try-catch blocks
- User-facing errors shown via `sonner` toast notifications
- Console logging for debugging
- Graceful fallbacks (e.g., default summaries if AI fails)

### Mobile-First Development
- Always test on mobile viewport
- Use `useIsMobile()` hook for conditional rendering
- Prefer separate mobile/desktop components for complex UIs
- Mobile: bottom navigation, desktop: header navigation

## Edge Function Development

### Testing Locally
```bash
# Start all services
supabase start

# Serve specific function
supabase functions serve transcribe-audio --no-verify-jwt

# Test with curl
curl -i --location --request POST 'http://localhost:54321/functions/v1/transcribe-audio' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{"audioData": "base64string", "fileName": "test.mp3"}'
```

### Deploying Functions
```bash
# Deploy single function
supabase functions deploy transcribe-audio

# Deploy all functions
supabase functions deploy
```

### Function Structure
All edge functions follow this pattern:
```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    // Function logic here

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
```

## Recent Architectural Improvements

### Completed (January 2025)

**Security & Configuration**:
- ✅ Added JWT verification to all 7 production edge functions
- ✅ Increased storage limit from 50MB to 60MB for consistency

**Code Quality & Patterns**:
- ✅ Replaced `location.reload()` with React Query invalidation pattern
- ✅ Created `groupService.ts` with 8 methods (CRUD for groups and notes-to-groups)
- ✅ Created `profileService.ts` with 7 methods (profile management and onboarding)
- ✅ Removed dual storage mechanism (deleted `note_ids` array, now uses only M2M table)
- ✅ Deleted 3 legacy edge functions (`save-audio-chunk`, `get-recording`, `check-prompts`)

**Impact**: Cleaner architecture, better security, consistent patterns, reduced code by ~100 lines

### Pending

**Deployment**:
- ⏳ Deploy `transcribe-audio` and `process-audio` functions (complex, 11 files each)
- ⏳ Final verification and testing of all changes

## Configuration Files

- `package.json` - Dependencies and scripts
- `vite.config.ts` - Vite configuration with path aliases
- `tsconfig.json` - TypeScript configuration
- `tailwind.config.ts` - Tailwind CSS configuration
- `supabase/config.toml` - Supabase local development config (JWT verification, storage limits)
- `eslint.config.js` - ESLint rules
- `.env` (not in repo) - Environment variables for local development

## Supabase Client Configuration

The Supabase client is configured in `/src/integrations/supabase/client.ts` with hardcoded credentials. This file is auto-generated and should not be manually edited. Connection details:
- URL: `https://fcsgjkojljmwwbeohdup.supabase.co`
- Project ID: `fcsgjkojljmwwbeohdup`

Import the client: `import { supabase } from '@/integrations/supabase/client'`
