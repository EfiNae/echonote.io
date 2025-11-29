# EchoNote Product Overview

**Last Updated**: November 2025
**Purpose**: Comprehensive reference for feature planning and system understanding

---

## 1. Product Overview & Features

### What is EchoNote?
EchoNote is an AI-powered voice note and brainstorming application that transcribes audio recordings, generates intelligent summaries, and provides contextual AI chat capabilities. Built for professionals and students who want to capture, organize, and brainstorm with their audio notes.

### Core Features

**Note Management**
- **Audio Recording**: Record voice notes directly in browser (up to 60MB)
- **File Upload**: Upload audio files with automatic format conversion
- **AI Transcription**: OpenAI Whisper-powered speech-to-text
- **Smart Summarization**: GPT-4o-mini generates titles and summaries automatically
- **RTL Language Support**: Automatic detection and rendering for Hebrew, Arabic, Farsi, Urdu
- **Note Organization**: Group notes into categories/folders
- **Search & Filter**: Find notes by title, content, or group
- **Pin Important Notes**: Keep critical notes at the top

**AI Brainstorming**
- **Contextual Chat**: AI conversations with attached notes as context
- **Persona System**: Multiple AI personalities (general, technical, creative, code tester, etc.)
- **Multi-Model Support**: Choose between GPT-4 or Claude models
- **Streaming Responses**: Real-time token-by-token AI responses
- **Web Search Integration**: Optional Brave Search for current information
- **Project Organization**: Organize chats into folders
- **Note Attachments**: Attach multiple notes to provide context (M2M relationships)
- **Meta-Summary Attachments**: Attach combined summaries from multiple notes

**Advanced Features**
- **Meta-Summaries**: Combine 2-3 note summaries into unified overview
- **File Conversion**: CloudConvert integration for non-MP3 formats
- **Public Sharing**: Generate shareable links for notes (30-day expiration)
- **Conversation Summarization**: Auto-compress old chat history to reduce tokens
- **Quota Management**: Track transcription and generation usage

**User Experience**
- **Mobile-First Design**: Fully responsive for desktop and mobile
- **Theme System**: Light/dark mode with custom presets (sunset, forest, ocean, midnight)
- **Onboarding Flow**: Multi-step wizard for new users (B2B context collection)
- **Real-Time Updates**: React Query auto-refreshes data across UI

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript + Vite |
| **UI Framework** | shadcn/ui (50+ components) + Tailwind CSS |
| **Backend** | Supabase (PostgreSQL + Edge Functions) |
| **Authentication** | Supabase Auth (email/password + Google OAuth) |
| **State Management** | React Query + React Context |
| **AI Models** | OpenAI (Whisper, GPT-4o-mini) + Anthropic Claude |
| **External Services** | CloudConvert (audio conversion), Brave Search (web search) |
| **Deployment** | Vite build + Supabase hosting |

---

## 2. Database Schema & Data Model

### Overview
- **16 core tables** + 1 materialized view
- **All tables have RLS (Row Level Security)** with user-based policies
- **3 M2M junction tables** for proper referential integrity
- **CASCADE deletes** for automatic cleanup
- **Multi-tenant architecture** with `user_id` isolation

### Core Tables

#### User & Profile Management

**profiles**
- **Purpose**: User account information, preferences, onboarding state
- **Key Fields**: `id` (FK to auth.users), `first_name`, `last_name`, `user_type` (student/professional), `field`, `topics`, `ai_preferences[]`, `onboarding_completed`, `user_context`, `ai_model_preference` (GPT/Claude)
- **Relationships**: Parent to notes, groups, chats

**usage_stats**
- **Purpose**: Track transcription and generation quotas
- **Key Fields**: `user_id` (PK), `words_used`, `words_limit` (default: 20000), `recordings_used`, `recordings_limit` (default: 10)
- **Relationships**: 1:1 with profiles (auto-created on signup)

#### Notes & Organization

**notes**
- **Purpose**: Store transcribed audio with summaries
- **Key Fields**: `id`, `user_id`, `title`, `summary`, `content` (full transcript), `type` (audio/pdf/doc/manual), `pinned`, `file_path`, `file_type`, `word_count`, `language`, `is_rtl` (RTL flag)
- **Relationships**: Parent to M2M relations with groups and chats
- **Indexes**: `notes_user_id_idx`

**note_groups**
- **Purpose**: Organize notes into categories/folders
- **Key Fields**: `id`, `user_id`, `name`, `color` (Tailwind class), `description`
- **Relationships**: Parent to M2M with notes
- **Indexes**: `note_groups_user_id_idx`

**notes_to_groups** (M2M Junction)
- **Purpose**: Map notes to multiple groups
- **Key Fields**: `note_id` (FK, CASCADE), `group_id` (FK, CASCADE)
- **Primary Key**: Composite (note_id, group_id)
- **Indexes**: Both foreign keys indexed

#### Brainstorming & Chat

**brainstorming_projects**
- **Purpose**: Organize chats into folders
- **Key Fields**: `id`, `user_id`, `title`, `created_at`
- **Relationships**: Parent to chats

**brainstorming_chats**
- **Purpose**: AI chat sessions
- **Key Fields**: `id`, `user_id`, `title`, `project_id` (FK, SET NULL), `persona_id` (AI persona identifier), `note_ids[]` (DEPRECATED - use M2M table)
- **Relationships**: Parent to messages, M2M with notes and meta-summaries

**brainstorming_chat_messages**
- **Purpose**: Chat conversation history
- **Key Fields**: `id`, `chat_id` (FK, CASCADE), `role` (user/assistant/system), `content`, `is_hidden`
- **Relationships**: Child of chats
- **Indexes**: `idx_brainstorming_chat_messages_chat_id`

**conversation_summaries**
- **Purpose**: Auto-generated conversation summaries for token optimization
- **Key Fields**: `id`, `chat_id` (FK, CASCADE), `summary_content`, `messages_summarized`, `is_active`
- **Relationships**: Child of chats
- **Indexes**: `idx_conversation_summaries_chat_id` (with created_at DESC)
- **Usage**: Generated every ~20 messages to reduce token usage

**chat_attached_notes** (M2M Junction)
- **Purpose**: Attach notes as context to chats
- **Key Fields**: `id`, `chat_id` (FK, CASCADE), `note_id` (FK, CASCADE), `user_id` (denormalized for RLS)
- **Unique Constraint**: (chat_id, note_id)
- **Helper Functions**: `insert_chat_attached_note()`, `delete_chat_attached_note()`, `get_chat_attached_notes()`

**chat_attached_meta_summaries** (M2M Junction)
- **Purpose**: Attach meta-summaries as context to chats
- **Key Fields**: `id`, `chat_id` (FK, CASCADE), `meta_summary_id` (FK, CASCADE), `user_id`
- **Pattern**: Same as chat_attached_notes

#### Meta-Summaries

**meta_summaries**
- **Purpose**: Combined summaries from 2-3 notes
- **Key Fields**: `id`, `user_id`, `title`, `content`, `summaries_included[]` (array of note IDs)
- **Relationships**: Parent to M2M with chats
- **Limit**: Max 3 notes per meta-summary

#### Sharing & Storage

**shared_notes**
- **Purpose**: Public share links for notes
- **Key Fields**: `id`, `note_id` (FK, CASCADE), `share_token` (UUID, unique), `expires_at` (default: +30 days)
- **Indexes**: `idx_shared_notes_token`
- **RLS**: Anonymous users can read via `is_note_shared()` function

**temp_recordings**
- **Purpose**: Temporary chunked audio storage during recording
- **Key Fields**: `id`, `user_id`, `chunk_data` (base64), `timestamp`
- **Cleanup**: Auto-delete entries >24 hours via `cleanup_old_recordings()`
- **Indexes**: `idx_temp_recordings_timestamp`

#### System Configuration

**system_prompts**
- **Purpose**: Configurable AI prompts for personas
- **Key Fields**: `id` (TEXT, PK), `content`, `description`
- **RLS**: Read-only for authenticated users
- **Triggers**: Auto-update `updated_at` timestamp

**unified_chats** (View)
- **Purpose**: Efficient query combining chats with project info
- **Definition**: JOIN brainstorming_chats + brainstorming_projects

### Data Relationships

```
profiles (user)
├── notes
│   ├── notes_to_groups → note_groups
│   └── chat_attached_notes → brainstorming_chats
├── note_groups
├── meta_summaries
│   └── chat_attached_meta_summaries → brainstorming_chats
├── brainstorming_projects
│   └── brainstorming_chats
│       ├── brainstorming_chat_messages
│       ├── conversation_summaries
│       ├── chat_attached_notes → notes
│       └── chat_attached_meta_summaries → meta_summaries
├── shared_notes
└── usage_stats (1:1)
```

### RLS Security Model

**Pattern 1: Direct Ownership** (profiles, notes, note_groups, projects, meta_summaries)
```sql
USING ((select auth.uid()) = user_id)
```

**Pattern 2: Inherited via Parent** (chat_messages, conversation_summaries)
```sql
USING (EXISTS (
  SELECT 1 FROM brainstorming_chats
  WHERE id = chat_id AND user_id = (select auth.uid())
))
```

**Pattern 3: Junction Tables** (notes_to_groups, chat_attached_notes)
```sql
USING (EXISTS (
  SELECT 1 FROM notes
  WHERE id = note_id AND user_id = (select auth.uid())
))
```

**Pattern 4: Public Access** (shared_notes)
```sql
-- Anonymous can read shared notes
USING (is_note_shared(note_id))
```

**Performance**: All policies wrap `auth.uid()` in SELECT to prevent per-row re-evaluation

### Key Architectural Decisions

**Why M2M Junction Tables Instead of Arrays?**
- ✅ Referential integrity via foreign keys
- ✅ Automatic CASCADE deletes
- ✅ Better query performance
- ✅ Proper normalization
- ❌ `brainstorming_chats.note_ids[]` exists but is DEPRECATED

**Deprecated Field**: `brainstorming_chats.note_ids` should NOT be used. Use `chat_attached_notes` table instead.

---

## 3. Backend Architecture

### Edge Functions (7 Production Functions)

All edge functions run on Deno, require JWT verification (`verify_jwt = true`), and include CORS headers.

#### 1. transcribe-audio
**Purpose**: Transcribe small audio files (<8MB) using Whisper + GPT-4o-mini

**Location**: `/supabase/functions/transcribe-audio/`

**Inputs**:
```typescript
{
  audioData: string,        // base64-encoded audio
  fileType: string,         // MIME type (e.g., "audio/mpeg")
  originalMimeType: string, // Original format
  userContext?: string      // Optional user profile context
}
```

**Processing**:
1. Validates payload size (max 60MB)
2. Calls OpenAI Whisper API for transcription
3. Uses GPT-4o-mini for summary and title generation
4. Detects language and RTL text patterns

**Outputs**:
```typescript
{
  transcription: string,
  summary: string,
  title: string,
  language: string,
  isRTL: boolean,
  processingDetails: object
}
```

**External APIs**: OpenAI (Whisper, GPT-4o-mini)

#### 2. process-audio
**Purpose**: Handle large audio files (8-60MB) with chunked processing

**Location**: `/supabase/functions/process-audio/`

**Inputs**: Same as transcribe-audio

**Processing**: Delegates to request handler for orchestration, uses chunked approach to avoid timeouts

**Outputs**: Same as transcribe-audio

**External APIs**: OpenAI (Whisper, GPT-4o-mini)

#### 3. chat-completion
**Purpose**: AI chat with context from attached notes/meta-summaries

**Location**: `/supabase/functions/chat-completion/`

**Inputs**:
```typescript
{
  messages: Array<{role, content}>,
  chatId?: string,
  noteIds?: string[],
  metaSummaryIds?: string[],
  enableWebSearch?: boolean,
  persona?: string
}
```

**Processing Flow**:
1. Detects search intent from user message
2. Fetches user's AI model preference (GPT or Claude)
3. Loads persona system prompt from database
4. Gathers attached notes/meta-summaries as context
5. Optionally performs web search (Brave Search API)
6. Calls appropriate AI service (OpenAI or Claude)
7. Returns streaming response

**Key Services**:
- `personaService.ts` - Manage AI personas
- `braveSearchService.ts` - Web search integration
- `openaiService.ts` - GPT-4 API calls
- `claudeService.ts` - Claude API calls
- `tokenBudgetService.ts` - Enforce token limits
- `summarizationService.ts` - Conversation compression

**Outputs**:
```typescript
{
  response: string,
  reasoning?: string[]  // For complex reasoning models
}
```

**External APIs**: OpenAI (GPT-4o-mini), Anthropic (Claude), Brave Search

#### 4. generate-meta-summary
**Purpose**: Combine 2-3 note summaries into unified overview

**Location**: `/supabase/functions/generate-meta-summary/`

**Inputs**:
```typescript
{
  noteIds: string[],  // 2-3 note IDs
  title: string,
  userId: string
}
```

**Processing**:
1. Validates max 3 notes
2. Fetches notes from database
3. Retrieves system prompt for meta-summary generation
4. Calls GPT-4o-mini with combined summaries
5. Saves to `meta_summaries` table

**Outputs**:
```typescript
{
  metaSummary: {
    id: string,
    content: string,
    title: string
  }
}
```

**External APIs**: OpenAI (GPT-4o-mini)

#### 5. convert-audio
**Purpose**: Convert non-MP3 audio files using CloudConvert

**Location**: `/supabase/functions/convert-audio/`

**Inputs**:
```typescript
{
  fileName: string,
  fileType: string,
  fileSize: number,
  processingMode: 'client' | 'storage',
  filePath?: string
}
```

**Processing Modes**:
- **Client-side**: Direct browser upload to CloudConvert
- **Server-side**: Upload from Supabase storage

**Outputs**:
```typescript
{
  jobId: string,
  uploadUrl: string,
  uploadParameters: object
}
```

**External APIs**: CloudConvert

#### 6. check-job-status
**Purpose**: Poll CloudConvert for conversion job status

**Location**: `/supabase/functions/check-job-status/`

**Inputs**:
```typescript
{
  jobId: string
}
```

**Outputs**:
```typescript
{
  status: 'processing' | 'finished' | 'error',
  complete: boolean,
  downloadUrl?: string,
  error: boolean,
  errorDetails?: string[],
  conversionInfo?: object  // Compression metrics
}
```

**External APIs**: CloudConvert

#### 7. check-cloudconvert-key
**Purpose**: Validate CloudConvert API key configuration

**Location**: `/supabase/functions/check-cloudconvert-key/`

**Inputs**: None (uses environment variable)

**Outputs**:
```typescript
{
  success: boolean,
  accountInfo?: object,
  error?: string,
  keyInfo?: object
}
```

**External APIs**: CloudConvert

### Service Layer (`/src/services/`)

The service layer abstracts all database and API operations from components.

#### Core CRUD Services

**noteService.ts**
- `createNote()` - Create note with transcription, summary, RTL flag
- `updateNote()` - Update note fields
- **Database**: `notes` table

**brainstormingService.ts**
- `fetchBrainstormingChats()` - Get all user's chats
- `createBrainstormingChat()` - Create chat with optional project and persona
- `updateBrainstormingChat()` - Rename/modify chat
- `deleteBrainstormingChat()` - Delete chat
- `moveToProject()` - Move chat to different folder
- `updateChatPersona()` - Set AI persona
- `addNotesToBrainstormingChat()` - Attach notes (M2M)
- `removeNoteFromChat()` - Detach note
- `fetchChatNotes()` - Get attached notes
- **Database**: `brainstorming_chats`, `chat_attached_notes`

**projectService.ts**
- `fetchProjects()`, `createProject()`, `updateProject()`, `deleteProject()`
- **Database**: `brainstorming_projects`

**groupService.ts**
- `getGroups()`, `createGroup()`, `updateGroup()`, `deleteGroup()`
- `addNoteToGroup()`, `removeNoteFromGroup()`, `getNotesInGroup()`
- **Database**: `note_groups`, `notes_to_groups`

**metaSummaryService.ts**
- `fetchMetaSummaries()`, `createMetaSummary()`, `deleteMetaSummary()`
- `attachMetaSummaryToChat()`, `removeMetaSummaryFromChat()`, `fetchChatMetaSummaries()`
- **Database**: `meta_summaries`, `chat_attached_meta_summaries`

**profileService.ts**
- `getCurrentProfile()`, `updateProfile()`, `updatePreferences()`
- `completeOnboarding()` - Mark onboarding complete, store B2B data
- `hasCompletedOnboarding()` - Check status
- `getAIModelPreference()`, `updateAIModelPreference()` - GPT/Claude selection
- **Database**: `profiles`

#### AI & Transcription Services

**transcriptionService.ts**
- `transcribeAudio()` - Call transcribe-audio edge function with base64 audio
- Returns: `{ transcription, summary, language, isRTL }`

**aiChatService.ts**
- `getChatCompletion()` - Call chat-completion edge function
- Supports streaming responses with callbacks
- Parameters: messages, chatId, noteIds, metaSummaryIds, persona

#### File Handling Services

**fileUploadService.ts**
- `handleFileTranscription()` - Route to appropriate transcription function
  - <8MB → `transcribe-audio`
  - 8-60MB → `process-audio`

**fileConversionService.ts**
- `processAudioFile()` - Complete conversion pipeline
  1. Calls CloudConvert via convert-audio
  2. Uploads file to CloudConvert
  3. Polls check-job-status (30 attempts, 5s intervals)
  4. Downloads converted MP3
  5. Returns converted file

**cloudConvert/fileConversion.ts**
- `convertAudioFile()` - Invoke convert-audio edge function
- `uploadToCloudConvert()` - Direct FormData upload

**cloudConvert/jobStatus.ts**
- `checkJobStatus()` - Poll conversion status
- `downloadConvertedFile()` - Fetch MP3 from download URL

### Data Flow Architecture

**Audio Recording/Upload Flow**:
```
User Records → useMediaRecorder → Blob → Base64
  ↓
fileUploadService.handleFileTranscription()
  ↓
Size Check: <8MB → transcribe-audio
           8-60MB → process-audio
  ↓
OpenAI Whisper (transcription) + GPT-4o-mini (summary)
  ↓
noteService.createNote() → Database
  ↓
React Query Invalidation → UI Update
```

**Brainstorming Chat Flow**:
```
User Message → aiChatService.getChatCompletion()
  ↓
chat-completion edge function
  ├─ Detect search intent
  ├─ Fetch AI model preference (GPT/Claude)
  ├─ Load persona system prompt
  ├─ Fetch attached notes from chat_attached_notes
  ├─ Fetch attached meta-summaries
  ├─ Optional: Brave Search API
  └─ Enforce token budget
  ↓
OpenAI/Claude API (based on preference)
  ↓
Stream Response → Frontend
  ↓
Message Persisted → Database
```

### External API Integrations

| Service | Purpose | Environment Variable | Used In |
|---------|---------|---------------------|---------|
| **OpenAI** | Whisper (transcription), GPT-4o-mini (summaries, chat) | `OPENAI_API_KEY` | transcribe-audio, process-audio, generate-meta-summary, chat-completion |
| **Anthropic Claude** | Alternative chat model | `ANTHROPIC_API_KEY` | chat-completion |
| **CloudConvert** | Audio format conversion | `CLOUDCONVERT_API_KEY` | convert-audio, check-job-status, check-cloudconvert-key |
| **Brave Search** | Web search for chat context | `BRAVE_SEARCH_API_KEY` | chat-completion |

### Key Backend Patterns

**File Size Routing**
- Direct: <8MB → `transcribe-audio`
- Chunked: 8-60MB → `process-audio`
- Rejected: >60MB (storage limit)

**M2M Operations**
- All M2M relationships use junction tables
- Services handle insert/delete operations
- Proper CASCADE cleanup on parent deletion

**Streaming & Polling**
- Chat: Server-Sent Events (SSE) for real-time streaming
- Job Status: Polling with 5s intervals, max 30 attempts (150s total)

---

## 4. Frontend Architecture

### Route Structure

| Route | Component | Purpose | Auth Required |
|-------|-----------|---------|---------------|
| `/` | `Index` | Main dashboard | Yes |
| `/auth` | `Auth` | Login/signup | No |
| `/onboarding` | `Onboarding` | Multi-step setup | Yes |
| `/settings` | `Settings` | User preferences | Yes |
| `/shared/:token` | `SharedNote` | Public note view | No |
| `/brainstorming` | `Brainstorming` | Chat list | Yes |
| `/brainstorming/:chatId` | `BrainstormingChat` | Individual chat | Yes |

**Protection**: `AuthGuard` wrapper checks session + onboarding status before rendering

### Component Organization

**Dashboard Components** (`/src/components/dashboard/`)
- `DesktopDashboard.tsx`, `MobileDashboard.tsx` - Responsive layouts
- `DashboardHeader.tsx` - Search and create button
- `MainSidebar.tsx` - Navigation and group selector
- `NotesList.tsx` - Grid/list of notes
- `CreateNoteDialog.tsx` - Note creation modal
- `notes/AudioRecorder.tsx` - Recording with controls
- `notes/FileUploader.tsx` - File upload
- `notes/NoteCard.tsx` - Individual note display
- `MetaSummaryDialog.tsx`, `CreateMetaSummaryDialog.tsx` - Meta-summaries

**Brainstorming Components** (`/src/components/brainstorming/`)
- `ChatContainer.tsx` - Chat interface
- `chat/ChatHeader.tsx` - Title, persona, options
- `chat/MessageList.tsx` - Chat history
- `chat/MessageBubble.tsx` - Individual message styling
- `chat/StreamingText.tsx` - Real-time streaming display
- `UnifiedSidebar.tsx` (Shared) - Projects/chats sidebar
- `AttachNotesModal.tsx` - Select notes for context
- `PersonaSelector.tsx` - Choose AI persona

**Shared Components** (`/src/components/shared/`)
- `UnifiedSidebar.tsx` - Navigation
- `ChatInput.tsx` - Message input field
- `LoadingSpinner.tsx` - Loading indicator

**Global Components**
- `GlobalHeader.tsx` - Top navigation
- `MobileNavBar.tsx` - Bottom mobile navigation
- `ThemeToggle.tsx` - Dark/light mode

### Custom Hooks Structure

**Profile & Auth**
```typescript
useProfile()              // Current user profile
useSupabaseAuth()        // Auth state
useGroups()              // Note groups
```

**Notes Management**
```typescript
useNotes(selectedGroup)              // Query notes
useNoteDialog()                      // Dialog state
useNoteActions()                     // CRUD operations
useDashboardActions(notes)           // Pin/unpin, search
useMetaSummaries()                   // Meta-summary ops
```

**Audio & Files**
```typescript
useAudioRecorder(profile)            // Record audio
useFileUpload(profile, onClose)      // Upload & convert
useMediaRecorder()                   // Low-level recording
```

**Brainstorming** (`/src/hooks/brainstorming/`)
```typescript
useBrainstormingChats()              // Query + mutations
useBrainstormingState()              // Orchestrates all state
useBrainstormingChatPage()           // All state for chat page
useChatsQuery()                      // Fetch chats
useChatMutations()                   // Create/update/delete
useNoteAttachmentMutations()         // Attach/detach notes
useChatNotesQuery()                  // Fetch attached notes
useChatCreation()                    // Create chat + initial message
```

**Chat Messages** (`/src/hooks/chat/`)
```typescript
useChatMessages(chatId)              // Fetch & manage messages
useStreamingChat({onStreamComplete}) // Stream AI responses
useAIResponse()                      // Call AI service
```

**Utilities**
```typescript
useIsMobile()                        // Detect mobile (<768px)
useTextDirection()                   // Detect RTL
useToast()                           // Show notifications
```

### State Management

**React Query** (Server State)
```typescript
// Configuration
{
  refetchOnWindowFocus: false,
  staleTime: 60000  // 1 minute
}

// Query Keys
['profile']              // User profile
['notes', groupId]       // Notes with filtering
['groups']              // Note groups
['chats']               // Brainstorming chats
['metaSummaries']       // Meta-summaries
['projects']            // Projects

// Invalidation Pattern (replaces location.reload())
await queryClient.invalidateQueries({ queryKey: ['notes'] });
```

**React Context** (UI State)
- `ThemeContext` - Dark/light mode + presets (sunset/forest/ocean/midnight)
- Preload script prevents flash of unstyled content

**Component State** (Local)
- Dialog open/closed states
- Form inputs
- Temporary UI state (selected items, loading)

### Architectural Patterns

**Service Layer Abstraction**
```typescript
// ❌ Bad: Direct Supabase calls
const { data } = supabase.from('notes').select();

// ✅ Good: Via service layer
const { data: notes } = useNotes('all');
```

**Component Composition**
```
Page (route) → Container → Presentational Components
              ↓
           Hooks (state)
              ↓
          Services (API)
```

**Mobile-First Responsive**
```typescript
const isMobile = useIsMobile();  // <768px

if (isMobile) {
  return <MobileDashboard />;
} else {
  return <DesktopDashboard />;
}
```

**Error Handling**
```typescript
const { toast } = useToast();

toast({
  title: "Success",
  description: "Note saved!"
});

toast({
  variant: "destructive",
  title: "Error",
  description: "Failed to save"
});
```

---

## 5. User Workflows

### Workflow 1: Create Note via Recording

```
1. User clicks "New Note" button
2. CreateNoteDialog opens
3. User clicks record (AudioRecorder)
4. Recording chunks captured via useMediaRecorder
5. User stops recording
6. AudioRecorder processes:
   - Sends to transcribe-audio (<8MB) or process-audio (8-60MB)
7. OpenAI Whisper transcribes
8. GPT-4o-mini generates summary + title
9. createNote service saves to database
10. Query invalidated → useNotes refetches
11. Notes list auto-updates
12. Dialog closes
```

**Components**: CreateNoteDialog, AudioRecorder
**Hooks**: useAudioRecorder
**Services**: noteService, transcriptionService

### Workflow 2: Create Note via File Upload

```
1. User clicks "Upload" in CreateNoteDialog
2. File selected via FileUploader
3. useFileUpload checks size:
   - <60MB: proceed
   - 60-150MB: show CompressionModal
   - >150MB: reject
4. Format check:
   - MP3: proceed to transcription
   - Other: CloudConvert converts to MP3
5. Same transcription pipeline as recording
6. Note saved, list updates
```

**Components**: FileUploader, CompressionModal
**Hooks**: useFileUpload
**Services**: fileUploadService, fileConversionService

### Workflow 3: Brainstorming Chat

```
1. User navigates to /brainstorming
2. useBrainstormingChats fetches chats & projects
3. User creates new chat or selects existing
4. ChatContainer loads with chatId
5. useChatMessages fetches history
6. User optionally attaches notes:
   - AttachNotesModal opens
   - useBrainstormingChats.addNotesToChat
   - M2M junction table updated
7. User types message in ChatInput
8. useStreamingChat handles response:
   - Calls chat-completion edge function
   - Sends message + attached notes as context
   - Streams response token-by-token
   - MessageList updates in real-time
9. Chat persists in database
```

**Components**: BrainstormingChat, ChatContainer, MessageList, AttachNotesModal
**Hooks**: useBrainstormingChats, useChatMessages, useStreamingChat
**Services**: brainstormingService, aiChatService

### Workflow 4: Create Meta-Summary

```
1. User opens CreateMetaSummaryDialog
2. User selects 2-3 notes
3. User confirms
4. generate-meta-summary edge function:
   - Fetches note summaries
   - Passes to GPT-4o-mini
   - Generates unified summary
5. Meta-summary saved to database
6. Query invalidated, list updates
7. User can attach to chats via chat_attached_meta_summaries
```

**Components**: CreateMetaSummaryDialog
**Hooks**: useMetaSummaries
**Services**: metaSummaryService

### Workflow 5: File Format Conversion

```
1. User uploads non-MP3 file
2. fileConversionService.processAudioFile():
   - convert-audio creates CloudConvert job
   - Returns upload URL
3. uploadToCloudConvert() sends FormData
4. check-job-status polls (5s intervals, max 30 attempts)
5. CloudConvert converts to MP3
6. downloadConvertedFile() fetches MP3
7. handleFileTranscription() proceeds
8. Same transcription pipeline
```

**Services**: fileConversionService, cloudConvert/*

### Workflow 6: Note Organization

```
1. User selects Note Group from sidebar
2. Dashboard filters notes by group_id
3. useNotes(selectedGroup) refetches
4. NotesList re-renders with filtered notes
5. User searches within group (frontend filter)
6. User pins/unpins note:
   - useDashboardActions.handlePinNote
   - Updates pinned flag in database
   - Invalidates notes query
   - Re-renders PinnedNotes section
```

**Hooks**: useGroups, useNotes, useDashboardActions
**Services**: groupService, noteService

---

## 6. Key Architectural Patterns

### 1. Service Layer Abstraction
**All database operations via services** - no direct Supabase calls in components

**Benefits**:
- Consistent error handling
- Centralized business logic
- Easier testing
- Clear separation of concerns

### 2. M2M Relationships (No Arrays)
**Use junction tables** instead of arrays for many-to-many relationships

**Examples**:
- `chat_attached_notes` (notes ↔ chats)
- `chat_attached_meta_summaries` (meta-summaries ↔ chats)
- `notes_to_groups` (notes ↔ groups)

**Benefits**:
- Referential integrity via foreign keys
- Proper CASCADE delete handling
- Efficient queries
- No array serialization issues

**Deprecated**: `brainstorming_chats.note_ids[]` - DO NOT USE

### 3. React Query Invalidation
**Replace `location.reload()`** with query invalidation

```typescript
// ❌ Bad
location.reload();

// ✅ Good
await queryClient.invalidateQueries({ queryKey: ['notes'] });
```

**Benefits**:
- Faster updates
- Preserves UI state
- No full page reload
- Better UX

### 4. Streaming Responses
**Real-time token-by-token AI responses**

**Implementation**:
- Server-Sent Events (SSE) from edge function
- `useStreamingChat` hook handles connection
- Messages update in real-time
- Persist after stream completes

### 5. RTL Language Support
**Automatic detection and rendering** for Hebrew, Arabic, Farsi, Urdu

**Flow**:
1. Transcription service detects RTL patterns
2. `is_rtl` flag stored in database
3. Components use flag for `dir="rtl"` attribute
4. Proper text alignment and rendering

### 6. Mobile-First Design
**Responsive with conditional rendering**

**Pattern**:
```typescript
const isMobile = useIsMobile();  // <768px

return isMobile ? <MobileDashboard /> : <DesktopDashboard />;
```

**Features**:
- Separate mobile/desktop components for complex UIs
- Sheet component for mobile modals
- Bottom navigation on mobile
- Floating action buttons

### 7. File Size Routing
**Automatic routing based on file size**

- Direct processing: <8MB → `transcribe-audio`
- Chunked processing: 8-60MB → `process-audio`
- Compression modal: 60-150MB (user choice)
- Reject: >150MB (storage limit)

### 8. Theme System with Preload
**Prevent flash of unstyled content**

**Implementation**:
- Preload script in `main.tsx` runs before React
- Immediate DOM manipulation for theme
- ThemeContext manages state
- Supports presets (sunset, forest, ocean, midnight)

### 9. Custom Hook Composition
**Small, focused hooks that combine**

```typescript
// Low-level
useQuery(), useState(), useCallback()

// Mid-level (feature-specific)
useNotes(), useChatMutations()

// High-level (orchestrators)
useBrainstormingState()  // Composes 6 hooks
useBrainstormingChatPage()  // All state for page
```

### 10. Edge Function Pattern
**Consistent structure across all functions**

```typescript
// CORS headers for all requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '...',
}

// OPTIONS preflight support
if (req.method === 'OPTIONS') {
  return new Response('ok', { headers: corsHeaders })
}

// JWT verification enabled (verify_jwt = true)
// Comprehensive error handling
// Appropriate HTTP status codes
```

---

## 7. Development & Configuration

### File Size Limits
- **Storage**: 60MB (configured in `supabase/config.toml`)
- **Upload**: 60MB max (validated in frontend + edge functions)
- **Direct processing**: <8MB → `transcribe-audio`
- **Chunked**: 8-60MB → `process-audio`

### Environment Variables
**Required in Supabase Edge Functions**:
- `OPENAI_API_KEY` - OpenAI API access (Whisper, GPT-4o-mini)
- `CLOUDCONVERT_API_KEY` - CloudConvert API access
- `BRAVE_SEARCH_API_KEY` - Brave Search API (optional)
- `ANTHROPIC_API_KEY` - Claude API access (optional)

### TypeScript Types
**Auto-generated** from Supabase schema:
- Location: `/src/integrations/supabase/types.ts`
- Import: `import { Database } from '@/integrations/supabase/types'`
- Type pattern: `Database['public']['Tables']['table_name']['Row']`

### Naming Conventions
- **Components**: PascalCase (`CreateNoteDialog.tsx`)
- **Hooks**: camelCase with `use` prefix (`useFileUpload.ts`)
- **Services**: camelCase files, named exports (`createNote`)
- **Types**: PascalCase (`UserProfile`, `Note`)

### Development Commands
```bash
npm run dev          # Start dev server (http://localhost:8080)
npm run build        # Production build
npm run lint         # ESLint
supabase start       # Start local Supabase (Docker required)
supabase db reset    # Reset local database
supabase functions serve <name>   # Test edge function
supabase functions deploy <name>  # Deploy edge function
```

---

## 8. Summary Statistics

| Category | Count |
|----------|-------|
| **Database Tables** | 16 |
| **Database Views** | 1 |
| **M2M Relations** | 3 |
| **RLS Policies** | 40+ |
| **Edge Functions** | 7 |
| **Service Files** | 10+ |
| **Custom Hooks** | 30+ |
| **UI Components (shadcn)** | 50+ |
| **Page Routes** | 7 |
| **External APIs** | 4 |

---

## 9. Recent Improvements (January 2025)

**Security & Configuration**:
- ✅ Added JWT verification to all 7 production edge functions
- ✅ Increased storage limit from 50MB to 60MB

**Code Quality & Patterns**:
- ✅ Replaced `location.reload()` with React Query invalidation
- ✅ Created `groupService.ts` with 8 methods
- ✅ Created `profileService.ts` with 7 methods
- ✅ Removed dual storage (deprecated `note_ids[]` array)
- ✅ Deleted 3 legacy edge functions

---

## Conclusion

EchoNote is a **production-ready, AI-powered note-taking platform** with:
- **Robust architecture**: Service layer, M2M relationships, RLS security
- **Modern tech stack**: React 18, TypeScript, Supabase, OpenAI
- **Excellent UX**: Mobile-first, real-time streaming, automatic transcription
- **Scalable patterns**: React Query caching, edge functions, proper normalization

This documentation provides a comprehensive reference for planning new features while maintaining architectural consistency.

---

**For questions or clarifications, refer to**:
- `/CLAUDE.md` - Implementation guidance
- `/supabase/migrations/` - Database schema history
- `/src/services/` - API layer implementation
- `/src/hooks/` - State management patterns
