
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { toast } from "@/hooks/use-toast";
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { useChatMessages } from '@/hooks/useChatMessages';
import { useTheme } from "@/contexts/ThemeContext";
import { AttachNotesModal } from './AttachNotesModal';
import ChatHeader from './chat/ChatHeader';
import MessageList from './chat/MessageList';
import ChatInput from './chat/ChatInput';
import { Note } from '@/types/notes';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { AttachMetaSummaryModal } from './AttachMetaSummaryModal';

interface ChatContainerProps {
  chatId: string;
}

const ChatContainer: React.FC<ChatContainerProps> = ({ chatId }) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  
  // Get hooks for interacting with brainstorming chats and meta summaries
  const { 
    fetchNotesForChat, 
    addNotesToChat, 
    removeNoteFromChat, 
    getBrainstormingChat 
  } = useBrainstormingChats();
  
  const { 
    attachMetaSummaryToChat, 
    removeMetaSummaryFromChat, 
    useMetaSummariesForChat 
  } = useMetaSummaries();
  
  // Component state
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [isAttachMetaModalOpen, setIsAttachMetaModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [chatTitle, setChatTitle] = useState<string>('');
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  
  // Track if data has been loaded to prevent continuous reloads
  const initialLoadCompletedRef = useRef(false);
  const currentChatIdRef = useRef<string | null>(null);
  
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
    addAssistantMessage 
  } = useChatMessages(undefined, chatId);

  // Memoize fetch functions to prevent unnecessary re-creation
  const fetchNotes = useCallback(async (id: string) => {
    console.log(`[ChatContainer] Fetching notes for chat ${id}`);
    try {
      return await fetchNotesForChat(id);
    } catch (error) {
      console.error('Error fetching notes:', error);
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
      console.log(`[ChatContainer] Initial load already completed for chat ${chatId}, skipping`);
      return;
    }
    
    console.log(`[ChatContainer] Loading chat data effect for chatId: ${chatId}, previous: ${currentChatIdRef.current}`);
    currentChatIdRef.current = chatId;
    
    const loadChatData = async () => {
      try {
        setIsLoadingAttachments(true);
        
        // Fetch chat details
        const chat = getBrainstormingChat(chatId);
        if (chat) {
          setChatTitle(chat.title);
        }
        
        // Fetch attached notes - only once per chat ID
        const notes = await fetchNotes(chatId);
        console.log(`[ChatContainer] Loaded ${notes.length} attached notes for chat ${chatId}`);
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
  }, [chatId, getBrainstormingChat, fetchNotes]);

  // Handler for sending messages - memoized
  const handleSendMessage = useCallback(async (message: string) => {
    try {
      await addMessage(message);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send your message. Please try again.",
        variant: "destructive",
      });
    }
  }, [addMessage]);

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
      
      // Create a detailed system message with note content for better context
      const contextMessage = `New notes attached to the conversation: ${newNotes.map(note => note.title).join(', ')}`;
      await addSystemMessage(contextMessage);
      
      // Add each note's content as separate system messages for better context
      for (const note of newNotes) {
        if (note.content) {
          const noteContentMessage = `Note "${note.title}":\n${note.content}`;
          await addSystemMessage(noteContentMessage);
        }
      }
      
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
      
      // Add system messages with meta-summary content
      const contextMessage = `New meta-summaries attached to the conversation: ${newMetaSummaries
        .filter(ms => selectedMetaSummaryIds.includes(ms.id))
        .map(ms => ms.title)
        .join(', ')}`;
      
      await addSystemMessage(contextMessage);
      
      // Add each meta-summary's content as a system message
      for (const metaSummaryId of selectedMetaSummaryIds) {
        const metaSummary = newMetaSummaries.find(ms => ms.id === metaSummaryId);
        if (metaSummary) {
          await addSystemMessage(`Meta-summary "${metaSummary.title}":\n${metaSummary.content}`);
        }
      }
      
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

  return (
    <div 
      className={`flex flex-col h-full ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`} 
      style={{ height: '100vh' }}
    >
      {/* Chat header */}
      <ChatHeader 
        chatId={chatId}
        onAttachNotes={() => setIsAttachModalOpen(true)}
        onAttachMetaSummaries={() => setIsAttachMetaModalOpen(true)}
        attachedNotes={attachedNotes}
        attachedMetaSummaries={attachedMetaSummaries}
        onDetachNote={handleDetachNote}
        onDetachMetaSummary={handleDetachMetaSummary}
      />
      
      {/* Messages area - using flex-grow to take available space */}
      <div className="flex-grow overflow-hidden">
        <MessageList 
          messages={messages} 
          isLoading={isLoading} 
        />
      </div>
      
      {/* Input area component - fixed at bottom */}
      <ChatInput 
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        attachedNotesCount={attachedNotes.length + attachedMetaSummaries.length}
        onAttachClick={() => setIsAttachModalOpen(true)}
      />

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

export default React.memo(ChatContainer);
