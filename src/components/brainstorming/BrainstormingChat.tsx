import React, { useState, useEffect, useMemo } from 'react';
import { toast } from "@/hooks/use-toast";
import { AttachNotesModal } from './AttachNotesModal';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { Note } from '@/types/notes';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from '@/components/shared/ChatInput';
import { useChatMessages } from '@/hooks/useChatMessages';
import { AttachMetaSummaryModal } from './AttachMetaSummaryModal';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { MetaSummary } from '@/services/metaSummaryService';
import { useIsMobile } from '@/hooks/use-mobile';
import { PersonaType, DEFAULT_PERSONA } from '@/types/personas';
import { useStreamingChat } from '@/hooks/chat/useStreamingChat';
import { useWebSearchToggle } from '@/hooks/chat/useWebSearchToggle';

interface BrainstormingChatProps {
  chatId: string;
  title: string;
  noteIds?: string[];
  initialMessage?: string;
}

export const BrainstormingChat: React.FC<BrainstormingChatProps> = ({
  chatId,
  title,
  noteIds = [],
  initialMessage
}) => {
  // Check if mobile view
  const isMobile = useIsMobile();
  
  const { addNotesToChat, removeNoteFromChat, fetchNotesForChat } = useBrainstormingChats();
  const {
    attachMetaSummaryToChat,
    removeMetaSummaryFromChat,
    useMetaSummariesForChat
  } = useMetaSummaries();
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [isAttachMetaModalOpen, setIsAttachMetaModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<PersonaType>(DEFAULT_PERSONA);
  
  // Use the custom hook for chat meta summaries
  const { data: attachedMetaSummaries = [], isLoading: metaSummariesLoading, refetch: refetchMetaSummaries } = useMetaSummariesForChat(chatId);

  // Use the custom hook for handling chat messages, passing the chatId
  const {
    messages,
    isLoading,
    addMessage,
    addSystemMessage,
    addAssistantMessage
  } = useChatMessages(initialMessage, chatId);

  // Use streaming hook for GPT-5 mini reasoning display
  const {
    isStreaming,
    isThinking,
    contentText,
    reasoningSteps,
    streamMessage,
    abort: abortStream,
    reset: resetStream,
  } = useStreamingChat({
    onStreamComplete: (content) => {
      console.log('[BrainstormingChat] Stream complete, content length:', content.length);
    },
    onError: (error) => {
      console.error('[BrainstormingChat] Streaming error:', error);
      toast({
        title: "Error",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get web search toggle state
  const { enabled: webSearchEnabled } = useWebSearchToggle(chatId || '');

  // Enable streaming for all personas
  const shouldUseStreaming = true;

  // Memoized streaming state for MessageList
  const streamingState = useMemo(() => {
    if (!shouldUseStreaming || !isStreaming) return undefined;
    return {
      isStreaming,
      isThinking,
      contentText,
      reasoningSteps,
    };
  }, [shouldUseStreaming, isStreaming, isThinking, contentText, reasoningSteps]);

  // Load attached notes when component mounts or chatId changes
  useEffect(() => {
    const loadAttachedNotes = async () => {
      if (chatId) {
        try {
          const notes = await fetchNotesForChat(chatId);
          console.log(`Loaded ${notes.length} attached notes for chat ${chatId}`);
          setAttachedNotes(notes);
        } catch (error) {
          console.error('Error loading attached notes:', error);
        }
      } else {
        setAttachedNotes([]);
      }
    };
    
    loadAttachedNotes();
  }, [chatId, fetchNotesForChat]);

  // Handle sending messages
  const handleSendMessage = async (message: string) => {
    try {
      // For code_tester persona, use streaming with reasoning display
      if (shouldUseStreaming) {
        console.log('[BrainstormingChat] Using streaming mode for code_tester persona');

        // First add the user message to local state immediately
        const userMessage = {
          id: crypto.randomUUID(),
          role: 'user' as const,
          content: message,
          timestamp: new Date().toISOString(),
        };

        // Create all messages including the new user message
        const allMessages = [
          ...messages.map(m => ({
            role: m.role as 'user' | 'assistant' | 'system',
            content: m.content,
            isHidden: m.isHidden,
          })),
          { role: 'user' as const, content: message },
        ];

        // DEBUG: Log toggle state before sending
        console.log('🔍 [DEBUG] Sending message with toggle state:', {
          webSearchEnabled,
          chatId,
          persona: selectedPersona,
          message: message.substring(0, 50) + '...'
        });

        // Start streaming the AI response
        const streamedContent = await streamMessage(allMessages, {
          chatId,
          noteIds: attachedNotes.map(n => n.id),
          metaSummaryIds: attachedMetaSummaries.map(ms => ms.id),
          persona: selectedPersona,
          reasoningEffort: 'medium',
          enableWebSearch: webSearchEnabled,
        });

        // After streaming completes, save both messages to the database
        if (streamedContent) {
          // Use the regular addMessage to persist to database
          // The UI already shows the streamed content, so this is just for persistence
          await addMessage(message, selectedPersona, attachedNotes.map(n => n.id), attachedMetaSummaries.map(ms => ms.id));
        }
      } else {
        // Standard non-streaming mode for other personas
        await addMessage(message, selectedPersona, attachedNotes.map(n => n.id), attachedMetaSummaries.map(ms => ms.id));
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send your message. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAttachNotes = async (selectedNoteIds: string[]) => {
    try {
      if (selectedNoteIds.length === 0) return;
      
      // Add notes to the chat
      await addNotesToChat({ chatId, noteIds: selectedNoteIds });
      
      // Reload the attached notes
      const updatedNotes = await fetchNotesForChat(chatId);
      setAttachedNotes(updatedNotes);
      
      // Get only the newly added notes
      const newNotes = updatedNotes.filter(note => 
        selectedNoteIds.includes(note.id)
      );
      
      // Create a system message with more concise context (titles only)
      const contextMessage = `New notes attached to the conversation: ${newNotes.map(note => note.title).join(', ')}`;
      
      // Add a system message (hidden from UI) to inform the AI about attached notes
      addSystemMessage(contextMessage);
      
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
      setTimeout(() => {
        if (responseLanguage === "he") {
          addAssistantMessage("קיבלתי את המידע מההערות שלך. אני אשתמש במידע זה כדי לעזור לך להמשיך בדיון.");
        } else {
          addAssistantMessage("I've received the information from your notes. I'll use this information to help you continue the discussion.");
        }
      }, 1000);
      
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
    }
  };
  
  const handleAttachMetaSummaries = async (selectedMetaSummaryIds: string[]) => {
    try {
      if (selectedMetaSummaryIds.length === 0) return;
      
      console.log("Attaching meta-summaries:", selectedMetaSummaryIds);
      
      // Process each meta-summary
      for (const metaSummaryId of selectedMetaSummaryIds) {
        // Attach the meta-summary to the chat
        await attachMetaSummaryToChat({
          chatId,
          metaSummaryId
        });
      }
      
      // Refresh the meta-summaries list
      await refetchMetaSummaries();
      
      // Get the newly attached meta-summaries
      const updatedMetaSummaries = await refetchMetaSummaries();
      const newMetaSummaries = updatedMetaSummaries.data || [];
      
      // Create a system message with the meta-summary titles
      const contextMessage = `New meta-summaries attached to the conversation: ${newMetaSummaries
        .filter(ms => selectedMetaSummaryIds.includes(ms.id))
        .map(ms => ms.title)
        .join(', ')}`;
      
      // Add a system message to inform the AI about attached meta-summaries
      addSystemMessage(contextMessage);
      
      // For each meta-summary, add its content as context in a system message
      for (const metaSummaryId of selectedMetaSummaryIds) {
        const metaSummary = newMetaSummaries.find(ms => ms.id === metaSummaryId);
        if (metaSummary) {
          addSystemMessage(`Meta-summary "${metaSummary.title}":\n${metaSummary.content}`);
        }
      }
      
      // Determine the language for response
      const userMessages = messages.filter(msg => msg.role === "user");
      let responseLanguage = "en";
      
      if (userMessages.length > 0) {
        const lastUserMessage = userMessages[userMessages.length - 1].content;
        // Simple detection for Hebrew
        if (/[\u0590-\u05FF]/.test(lastUserMessage)) {
          responseLanguage = "he";
        }
      }
      
      // Add AI response acknowledging the added meta-summaries
      setTimeout(() => {
        if (responseLanguage === "he") {
          addAssistantMessage("קיבלתי את המידע מהמטא-סיכומים שלך. אני אשתמש במידע מורחב זה כדי לעזור לך בדיון.");
        } else {
          addAssistantMessage("I've received the information from your meta-summaries. I'll use this synthesized content to help enhance our discussion.");
        }
      }, 1000);
      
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
      setIsAttachMetaModalOpen(false);
    }
  };
  
  const handleDetachNote = async (noteId: string) => {
    try {
      // Updated: Now passing an object with chatId and noteId
      await removeNoteFromChat({ chatId, noteId });
      
      // Update the attached notes list
      setAttachedNotes(prev => prev.filter(note => note.id !== noteId));
      
      // Add a system message about the removed note
      const removedNote = attachedNotes.find(note => note.id === noteId);
      if (removedNote) {
        addSystemMessage(`Note "${removedNote.title}" has been removed from the conversation.`);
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
  };
  
  const handleDetachMetaSummary = async (metaSummaryId: string) => {
    try {
      await removeMetaSummaryFromChat({
        chatId, 
        metaSummaryId
      });
      
      // Refresh the meta-summaries list
      await refetchMetaSummaries();
      
      // Add a system message about the removed meta-summary
      const removedMetaSummary = attachedMetaSummaries.find(ms => ms.id === metaSummaryId);
      if (removedMetaSummary) {
        addSystemMessage(`Meta-summary "${removedMetaSummary.title}" has been removed from the conversation.`);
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
  };

  return (
    <div className="flex flex-col h-full bg-background" style={{ height: '100vh' }}>
      {/* Chat header component */}
      <ChatHeader 
        title={title} 
        onAttachNotes={() => setIsAttachModalOpen(true)}
        onAttachMetaSummaries={() => setIsAttachMetaModalOpen(true)}
        attachedNotesCount={attachedNotes.length}
        attachedMetaSummariesCount={attachedMetaSummaries.length}
        attachedNotes={attachedNotes}
        attachedMetaSummaries={attachedMetaSummaries}
        onDetachNote={handleDetachNote}
        onDetachMetaSummary={handleDetachMetaSummary}
        maxNotes={10}
        maxMetaSummaries={3}
        isMobile={isMobile}
      />
      
      {/* Messages area component - using flex-grow to take available space */}
      <div className="flex-grow overflow-hidden" style={{ height: 'calc(100vh - 170px)' }}>
        <MessageList
          messages={messages}
          isLoading={isLoading || isStreaming}
          streamingState={streamingState}
        />
      </div>
      
      {/* Input area component - fixed height at bottom */}
      <div className={`${isMobile ? 'pb-16' : ''}`}>
        <ChatInput
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          attachedNotesCount={attachedNotes.length + attachedMetaSummaries.length}
          selectedPersona={selectedPersona}
          onPersonaChange={setSelectedPersona}
        />
      </div>

      {/* Attach Notes Modal */}
      <AttachNotesModal
        isOpen={isAttachModalOpen}
        onClose={() => setIsAttachModalOpen(false)}
        onAttach={handleAttachNotes}
        existingNoteIds={attachedNotes.map(note => note.id)}
        maxNotes={10}
      />
      
      {/* Attach Meta-Summary Modal */}
      <AttachMetaSummaryModal
        isOpen={isAttachMetaModalOpen}
        onClose={() => setIsAttachMetaModalOpen(false)}
        onAttach={handleAttachMetaSummaries}
        existingMetaSummaryIds={attachedMetaSummaries.map(ms => ms.id)}
        maxMetaSummaries={3}
      />
    </div>
  );
};
