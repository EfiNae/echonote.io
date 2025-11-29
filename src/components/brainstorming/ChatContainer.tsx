import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { toast } from "@/hooks/use-toast";
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { useChatMessages, ChatMessage } from '@/hooks/useChatMessages';
import { useChatStorage } from '@/hooks/chat/useChatStorage';
import { AttachNotesModal } from './AttachNotesModal';
import ChatHeader from './chat/ChatHeader';
import MessageList from './chat/MessageList';
import ChatInput from '@/components/shared/ChatInput';
import { Note } from '@/types/notes';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { AttachMetaSummaryModal } from './AttachMetaSummaryModal';
import { PersonaType, DEFAULT_PERSONA } from '@/types/personas';
import { useStreamingChat } from '@/hooks/chat/useStreamingChat';
import { useWebSearchToggle } from '@/hooks/chat/useWebSearchToggle';

interface ChatContainerProps {
  chatId: string;
}

const ChatContainer: React.FC<ChatContainerProps> = ({ chatId }) => {
  
  // Get hooks for interacting with brainstorming chats and meta summaries
  const {
    chats,
    fetchNotesForChat,
    addNotesToChat,
    removeNoteFromChat,
    getBrainstormingChat,
    updateChatPersona
  } = useBrainstormingChats();
  
  const { 
    attachMetaSummaryToChat, 
    removeMetaSummaryFromChat, 
    useMetaSummariesForChat 
  } = useMetaSummaries();
  
  // Get saveMessage for persisting streaming messages
  const { saveMessage } = useChatStorage(chatId);

  // Component state
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [isAttachMetaModalOpen, setIsAttachMetaModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [chatTitle, setChatTitle] = useState<string>('');
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<PersonaType>(DEFAULT_PERSONA);

  // Local messages shown during streaming (user message + placeholder assistant)
  const [localStreamingMessages, setLocalStreamingMessages] = useState<ChatMessage[]>([]);

  // Use streaming hook for GPT-5 mini (simplified - no reasoning steps display)
  const {
    isStreaming,
    isThinking,
    contentText,
    streamMessage,
    abort: abortStream,
    reset: resetStream,
  } = useStreamingChat({
    onStreamComplete: (content) => {
      console.log('[ChatContainer] Stream complete, content length:', content.length);
    },
    onError: (error) => {
      console.error('[ChatContainer] Streaming error:', error);
      toast({
        title: "Error",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get web search toggle state
  const { enabled: webSearchEnabled } = useWebSearchToggle(chatId || '');

  // Track if data has been loaded to prevent continuous reloads
  const initialLoadCompletedRef = useRef(false);
  const currentChatIdRef = useRef<string | null>(null);

  // Refs to track previous array values for stable memoization
  const prevAttachedNotesRef = useRef<Note[]>([]);
  const prevAttachedMetaSummariesRef = useRef<any[]>([]);
  
  // Use the meta summaries hook with the current chat ID
  const { 
    data: attachedMetaSummaries = [], 
    isLoading: metaSummariesLoading, 
    refetch: refetchMetaSummaries 
  } = useMetaSummariesForChat(chatId);
  
  // Use the chat messages hook with the current chat ID
  const {
    messages,
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage,
    setStreamingActive,
    refreshMessages
  } = useChatMessages(undefined, chatId);

  // Enable streaming for all personas
  const shouldUseStreaming = true;

  // Memoized streaming state for MessageList (simplified - no reasoning steps)
  const streamingState = useMemo(() => {
    if (!shouldUseStreaming || !isStreaming) return undefined;
    return {
      isStreaming,
      isThinking,
      contentText,
    };
  }, [shouldUseStreaming, isStreaming, isThinking, contentText]);

  // Memoize fetch functions to prevent unnecessary re-creation
  const fetchNotes = useCallback(async (id: string) => {
    try {
      return await fetchNotesForChat(id);
    } catch (error) {
      console.error('[ChatContainer] Error fetching notes:', error);
      return [];
    }
  }, [fetchNotesForChat]);

  // Effect to load chat data when the component mounts or chatId changes
  useEffect(() => {
    // Skip if no chatId
    if (!chatId) return;

    // Check if chatId changed
    const isSameChatId = currentChatIdRef.current === chatId;

    // Skip if we've already loaded this chat and the ID hasn't changed
    if (initialLoadCompletedRef.current && isSameChatId) {
      return;
    }

    currentChatIdRef.current = chatId;

    const loadChatData = async () => {
      try {
        setIsLoadingAttachments(true);

        // Fetch chat details
        const chat = getBrainstormingChat(chatId);
        if (chat) {
          setChatTitle(chat.title);
          // Load persisted persona or use default
          const chatPersona = (chat.persona_id as PersonaType) || DEFAULT_PERSONA;
          setSelectedPersona(chatPersona);
        }

        // Fetch attached notes - only once per chat ID
        const notes = await fetchNotes(chatId);
        setAttachedNotes(notes);

        // Mark that we've loaded data for this chat
        initialLoadCompletedRef.current = true;

      } catch (error) {
        console.error('[ChatContainer] Error loading chat data:', error);
        toast({
          title: "Error",
          description: "Failed to load chat data.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingAttachments(false);
      }
    };

    loadChatData();

    // Reset the initialLoadCompleted flag when component unmounts
    return () => {
      // Don't reset on unmount - only reset when chatId changes
      // which we handle at the start of the effect
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]); // Only depend on chatId - functions are accessed from closure

  // Separate effect to update persona when chat data becomes available in the cache
  // This handles the case where the chat wasn't in the cache initially but loads later
  // Use a ref to track the persona to avoid circular dependency
  const selectedPersonaRef = useRef(selectedPersona);
  useEffect(() => {
    selectedPersonaRef.current = selectedPersona;
  }, [selectedPersona]);

  useEffect(() => {
    if (!chatId || selectedPersonaRef.current !== DEFAULT_PERSONA) return;

    const chat = getBrainstormingChat(chatId);
    if (chat && chat.persona_id) {
      const chatPersona = chat.persona_id as PersonaType;
      if (chatPersona !== selectedPersonaRef.current) {
        setSelectedPersona(chatPersona);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]); // Only depend on chatId - selectedPersona accessed via ref

  // Handler for persona change - persists to database
  const handlePersonaChange = useCallback((persona: PersonaType) => {
    setSelectedPersona(persona);
    // Use the mutation to update the database and cache
    updateChatPersona({ chatId, personaId: persona });
  }, [chatId, updateChatPersona]);

  // Handler for sending messages - memoized
  const handleSendMessage = useCallback(async (message: string) => {
    try {
      const noteIds = attachedNotes.map(note => note.id);
      const metaSummaryIds = attachedMetaSummaries.map(ms => ms.id);

      // For code_tester persona, use streaming with reasoning display
      if (shouldUseStreaming) {

        // Tell useChatMessages to ignore realtime subscription during streaming
        setStreamingActive(true);

        // Create the user message object
        const userMessage = {
          id: crypto.randomUUID(),
          role: 'user' as const,
          content: message,
          timestamp: new Date().toISOString(),
        };

        // Add user message to local state immediately so it appears in UI
        setLocalStreamingMessages([userMessage]);

        // Create all messages including the new user message for AI context
        const allMessages = [
          ...messages.map(m => ({
            role: m.role as 'user' | 'assistant' | 'system',
            content: m.content,
            isHidden: m.isHidden,
          })),
          { role: 'user' as const, content: message },
        ];

        // Start streaming the AI response
        const streamedContent = await streamMessage(allMessages, {
          chatId,
          noteIds,
          metaSummaryIds,
          persona: selectedPersona,
          reasoningEffort: 'medium',
          enableWebSearch: webSearchEnabled,
        });

        // After streaming completes, save both messages to the database
        if (streamedContent) {

          // Create assistant message with final content
          const assistantMessage = {
            id: crypto.randomUUID(),
            role: 'assistant' as const,
            content: streamedContent,
            timestamp: new Date().toISOString(),
          };

          // IMPORTANT: Add the final assistant message to localStreamingMessages BEFORE
          // the streaming state changes to false. This ensures the content stays visible
          // during the transition from streaming to database-loaded state.
          setLocalStreamingMessages([userMessage, assistantMessage]);

          // Save user message first
          await saveMessage(userMessage);
          // Save assistant message
          await saveMessage(assistantMessage);

          // Re-enable realtime subscription and refresh messages from database
          setStreamingActive(false);
          await refreshMessages();

          // NOW clear local streaming messages after refresh is complete
          setLocalStreamingMessages([]);
        } else {
          // Even if no content, re-enable realtime subscription
          setStreamingActive(false);
          setLocalStreamingMessages([]);
        }
      } else {
        // Standard non-streaming mode for other personas
        await addMessage(message, selectedPersona, noteIds, metaSummaryIds);
      }
    } catch (error) {
      console.error('[ChatContainer] Error sending message:', error);
      // Ensure streaming flag is reset on error
      setStreamingActive(false);
      setLocalStreamingMessages([]);
      toast({
        title: "Error",
        description: "Failed to send your message. Please try again.",
        variant: "destructive",
      });
    }
  }, [addMessage, selectedPersona, attachedNotes, attachedMetaSummaries, shouldUseStreaming, streamMessage, chatId, messages, saveMessage, setStreamingActive, refreshMessages]);

  // Handler for attaching notes - memoized with chatId dependency
  const handleAttachNotes = useCallback(async (selectedNoteIds: string[]) => {
    if (!selectedNoteIds.length) return;
    
    try {
      setIsLoadingAttachments(true);
      
      // Add notes to the chat
      await addNotesToChat({ chatId, noteIds: selectedNoteIds });
      
      // Reload the attached notes
      const updatedNotes = await fetchNotes(chatId);
      setAttachedNotes(updatedNotes);
      
      // Get only the newly added notes
      const newNotes = updatedNotes.filter(note => 
        selectedNoteIds.includes(note.id)
      );
      
      // Create a system message announcing attached notes
      const contextMessage = `New notes attached to the conversation: ${newNotes.map(note => note.title).join(', ')}`;
      await addSystemMessage(contextMessage);
      
      // Determine the language to use for the response
      const userMessages = messages.filter(msg => msg.role === "user");
      let responseLanguage = "en";
      
      if (userMessages.length > 0) {
        const lastUserMessage = userMessages[userMessages.length - 1].content;
        // Simple detection for Hebrew
        if (/[\u0590-\u05FF]/.test(lastUserMessage)) {
          responseLanguage = "he";
        }
      }
      
      // Add AI response acknowledging the added notes
      const acknowledgmentMessage = responseLanguage === "he"
        ? "קיבלתי את המידע מההערות שלך. אני אשתמש במידע זה כדי לעזור לך להמשיך בדיון."
        : "I've received the information from your notes. I'll use this information to help you continue the discussion.";
        
      await addAssistantMessage(acknowledgmentMessage);
      
      // Show success message
      toast({
        title: "Notes attached",
        description: `${selectedNoteIds.length} note(s) attached to this chat.`,
      });
    } catch (error) {
      console.error('Error attaching notes:', error);
      toast({
        title: "Error",
        description: "Failed to attach notes to this chat.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingAttachments(false);
      setIsAttachModalOpen(false);
    }
  }, [chatId, addNotesToChat, fetchNotes, addSystemMessage, addAssistantMessage, messages]);
  
  // Handler for attaching meta summaries - memoized
  const handleAttachMetaSummaries = useCallback(async (selectedMetaSummaryIds: string[]) => {
    if (!selectedMetaSummaryIds.length) return;
    
    try {
      setIsLoadingAttachments(true);
      
      // Process each meta-summary
      for (const metaSummaryId of selectedMetaSummaryIds) {
        await attachMetaSummaryToChat({
          chatId,
          metaSummaryId
        });
      }
      
      // Refresh the meta-summaries list
      const result = await refetchMetaSummaries();
      const newMetaSummaries = result.data || [];
      
      // Add system message announcing attached meta-summaries
      const contextMessage = `New meta-summaries attached to the conversation: ${newMetaSummaries
        .filter(ms => selectedMetaSummaryIds.includes(ms.id))
        .map(ms => ms.title)
        .join(', ')}`;

      await addSystemMessage(contextMessage);
      
      // Determine the language for response
      const userMessages = messages.filter(msg => msg.role === "user");
      let responseLanguage = "en";
      
      if (userMessages.length > 0) {
        const lastUserMessage = userMessages[userMessages.length - 1].content;
        if (/[\u0590-\u05FF]/.test(lastUserMessage)) {
          responseLanguage = "he";
        }
      }
      
      // Add AI response acknowledging the added meta-summaries
      const acknowledgmentMessage = responseLanguage === "he"
        ? "קיבלתי את המידע מהמטא-סיכומים שלך. אני אשתמש במידע מורחב זה כדי לעזור לך בדיון."
        : "I've received the information from your meta-summaries. I'll use this synthesized content to help enhance our discussion.";
        
      await addAssistantMessage(acknowledgmentMessage);
      
      // Show success message
      toast({
        title: "Meta-summaries attached",
        description: `${selectedMetaSummaryIds.length} meta-summary(s) attached to this chat.`,
      });
    } catch (error) {
      console.error('Error attaching meta-summaries:', error);
      toast({
        title: "Error",
        description: "Failed to attach meta-summaries to this chat.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingAttachments(false);
      setIsAttachMetaModalOpen(false);
    }
  }, [chatId, attachMetaSummaryToChat, refetchMetaSummaries, addSystemMessage, addAssistantMessage, messages]);
  
  // Handler for detaching notes - memoized
  const handleDetachNote = useCallback(async (noteId: string) => {
    try {
      console.log(`Starting to detach note ${noteId} from chat ${chatId}`);
      
      // Pass parameters as an object with chatId and noteId
      await removeNoteFromChat({ chatId, noteId });
      
      // Update the attached notes list
      setAttachedNotes(prev => prev.filter(note => note.id !== noteId));
      
      // Add a system message about the removed note
      const removedNote = attachedNotes.find(note => note.id === noteId);
      if (removedNote) {
        await addSystemMessage(`Note "${removedNote.title}" has been removed from the conversation.`);
      }
      
      toast({
        title: "Note removed",
        description: "The note has been detached from this chat.",
      });
    } catch (error) {
      console.error('Error detaching note:', error);
      toast({
        title: "Error",
        description: "Failed to detach note from this chat.",
        variant: "destructive",
      });
    }
  }, [chatId, removeNoteFromChat, attachedNotes, addSystemMessage]);
  
  // Handler for detaching meta summaries - memoized
  const handleDetachMetaSummary = useCallback(async (metaSummaryId: string) => {
    try {
      // Pass parameters as an object with chatId and metaSummaryId
      await removeMetaSummaryFromChat({
        chatId,
        metaSummaryId
      });

      // Refresh the meta-summaries list
      await refetchMetaSummaries();

      // Add a system message about the removed meta-summary
      const removedMetaSummary = attachedMetaSummaries.find(ms => ms.id === metaSummaryId);
      if (removedMetaSummary) {
        await addSystemMessage(`Meta-summary "${removedMetaSummary.title}" has been removed from the conversation.`);
      }

      toast({
        title: "Meta-summary removed",
        description: "The meta-summary has been detached from this chat.",
      });
    } catch (error) {
      console.error('Error detaching meta-summary:', error);
      toast({
        title: "Error",
        description: "Failed to detach meta-summary from this chat.",
        variant: "destructive",
      });
    }
  }, [chatId, removeMetaSummaryFromChat, refetchMetaSummaries, attachedMetaSummaries, addSystemMessage]);

  // Memoize modal callbacks to prevent ChatHeader re-renders
  const handleOpenAttachModal = useCallback(() => setIsAttachModalOpen(true), []);
  const handleCloseAttachModal = useCallback(() => setIsAttachModalOpen(false), []);
  const handleOpenAttachMetaModal = useCallback(() => setIsAttachMetaModalOpen(true), []);
  const handleCloseAttachMetaModal = useCallback(() => setIsAttachMetaModalOpen(false), []);

  // Memoize arrays based on their IDs to prevent ChatHeader re-renders
  // Only create new reference if the IDs actually changed
  const memoizedAttachedNotes = useMemo(() => {
    const currentIds = attachedNotes.map(n => n.id).sort().join(',');
    const prevIds = prevAttachedNotesRef.current.map(n => n.id).sort().join(',');

    if (currentIds === prevIds && prevAttachedNotesRef.current.length > 0) {
      return prevAttachedNotesRef.current;
    }

    prevAttachedNotesRef.current = attachedNotes;
    return attachedNotes;
  }, [attachedNotes]);

  const memoizedAttachedMetaSummaries = useMemo(() => {
    const currentIds = attachedMetaSummaries.map(ms => ms.id).sort().join(',');
    const prevIds = prevAttachedMetaSummariesRef.current.map(ms => ms.id).sort().join(',');

    if (currentIds === prevIds && prevAttachedMetaSummariesRef.current.length > 0) {
      return prevAttachedMetaSummariesRef.current;
    }

    prevAttachedMetaSummariesRef.current = attachedMetaSummaries;
    return attachedMetaSummaries;
  }, [attachedMetaSummaries]);

  // Combine database messages with local streaming messages
  // During streaming, show: database messages + user message + streaming placeholder
  // We include isStreaming in deps to ensure placeholder is added when streaming starts
  const combinedMessages = useMemo(() => {
    if (localStreamingMessages.length > 0 || isStreaming) {
      // Check if the local messages already contain an assistant message (post-streaming state)
      const hasAssistantInLocal = localStreamingMessages.some(m => m.role === 'assistant');

      // During streaming, append local messages (user message during streaming)
      // Also add a placeholder assistant message that will receive streamed content
      const combinedList = [...messages, ...localStreamingMessages];

      // If streaming is active and we don't have an assistant message yet, add a placeholder
      if (isStreaming && !hasAssistantInLocal) {
        combinedList.push({
          id: 'streaming-assistant',
          role: 'assistant' as const,
          content: '', // Will be replaced by streaming content via streamingState
          timestamp: new Date().toISOString(),
        });
      }

      return combinedList;
    }
    return messages;
  }, [messages, localStreamingMessages, isStreaming]); // Include isStreaming to add placeholder when streaming starts

  return (
    <div
      className="flex flex-col flex-1 h-full bg-background"
    >
      {/* Chat header */}
      <ChatHeader
        chatId={chatId}
        onAttachNotes={handleOpenAttachModal}
        onAttachMetaSummaries={handleOpenAttachMetaModal}
        attachedNotes={memoizedAttachedNotes}
        attachedMetaSummaries={memoizedAttachedMetaSummaries}
        onDetachNote={handleDetachNote}
        onDetachMetaSummary={handleDetachMetaSummary}
        selectedPersona={selectedPersona}
      />

      {/* Messages area - using flex-grow to take available space */}
      <div className="flex-grow overflow-auto">
        <MessageList
          messages={combinedMessages}
          isLoading={isLoading && !isStreaming}
          streamingState={streamingState}
        />
      </div>

      {/* Input area component - fixed at bottom */}
      <ChatInput
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        attachedNotesCount={attachedNotes.length + attachedMetaSummaries.length}
        onAttachClick={handleOpenAttachModal}
        selectedPersona={selectedPersona}
        onPersonaChange={handlePersonaChange}
      />

      {/* Attach Notes Modal */}
      <AttachNotesModal
        isOpen={isAttachModalOpen}
        onClose={handleCloseAttachModal}
        onAttach={handleAttachNotes}
        existingNoteIds={attachedNotes.map(note => note.id)}
        maxNotes={10}
      />

      {/* Attach Meta-Summary Modal */}
      <AttachMetaSummaryModal
        isOpen={isAttachMetaModalOpen}
        onClose={handleCloseAttachMetaModal}
        onAttach={handleAttachMetaSummaries}
        existingMetaSummaryIds={attachedMetaSummaries.map(ms => ms.id)}
        maxMetaSummaries={3}
      />
    </div>
  );
};

export default React.memo(ChatContainer);
