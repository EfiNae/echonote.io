
import React, { useEffect, useState, useCallback, memo, useMemo } from 'react';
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
  
  const { fetchNotesForChat, addNotesToChat, removeNoteFromChat } = useBrainstormingChats();
  const { 
    attachMetaSummaryToChat, 
    removeMetaSummaryFromChat, 
    useMetaSummariesForChat 
  } = useMetaSummaries();
  
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [isAttachMetaModalOpen, setIsAttachMetaModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  
  // Use the custom hook for chat meta summaries
  const { data: attachedMetaSummaries = [], isLoading: metaSummariesLoading, refetch: refetchMetaSummaries } = useMetaSummariesForChat(chatId);
  
  // Use the custom hook for handling chat messages
  const { messages, isLoading, addMessage, addSystemMessage, addAssistantMessage } = useChatMessages(undefined, chatId);

  // Memoize messages to prevent unnecessary re-renders
  const memoizedMessages = useMemo(() => messages, [messages]);

  // Load attached notes when component mounts or chatId changes
  useEffect(() => {
    let isMounted = true;
    
    const loadAttachedNotes = async () => {
      if (chatId) {
        try {
          const notes = await fetchNotesForChat(chatId);
          if (isMounted) {
            setAttachedNotes(notes);
          }
        } catch (error) {
          console.error('Error loading attached notes:', error);
        }
      } else if (isMounted) {
        setAttachedNotes([]);
      }
    };
    
    loadAttachedNotes();
    
    return () => {
      isMounted = false;
    };
  }, [chatId, fetchNotesForChat]);

  // Handle sending messages - memoized to prevent re-creation on renders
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

  // Attach notes handler - memoized
  const handleAttachNotes = useCallback(async (selectedNoteIds: string[]) => {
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
  }, [addAssistantMessage, addNotesToChat, addSystemMessage, chatId, fetchNotesForChat, messages]);
  
  // Attach meta summaries handler - memoized
  const handleAttachMetaSummaries = useCallback(async (selectedMetaSummaryIds: string[]) => {
    try {
      if (selectedMetaSummaryIds.length === 0) return;
      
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
      await addSystemMessage(contextMessage);
      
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
  }, [addAssistantMessage, addSystemMessage, attachMetaSummaryToChat, chatId, messages, refetchMetaSummaries]);
  
  // Detach note handler - memoized
  const handleDetachNote = useCallback(async (noteId: string) => {
    try {
      await removeNoteFromChat(chatId, noteId);
      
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
  }, [addSystemMessage, chatId, removeNoteFromChat, attachedNotes]);
  
  // Detach meta summary handler - memoized
  const handleDetachMetaSummary = useCallback(async (metaSummaryId: string) => {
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
  }, [addSystemMessage, attachedMetaSummaries, chatId, refetchMetaSummaries, removeMetaSummaryFromChat]);

  return (
    <div className={`flex flex-col h-full ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`} style={{ height: '100vh' }}>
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
          messages={memoizedMessages} 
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

export default memo(ChatContainer);
