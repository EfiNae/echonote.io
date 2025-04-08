
import React, { useState, useEffect, useCallback } from 'react';
import { toast } from "@/hooks/use-toast";
import { AttachNotesModal } from './AttachNotesModal';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { Note } from '@/types/notes';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { useChatMessages } from '@/hooks/useChatMessages';
import { useTheme } from "@/contexts/ThemeContext";
import { AttachMetaSummaryModal } from './AttachMetaSummaryModal';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { MetaSummary } from '@/services/metaSummaryService';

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
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { addNotesToChat, removeNoteFromChat, fetchNotesForChat } = useBrainstormingChats();
  const { 
    attachMetaSummaryToChat, 
    removeMetaSummaryFromChat, 
    useMetaSummariesForChat 
  } = useMetaSummaries();
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [isAttachMetaModalOpen, setIsAttachMetaModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [lastUserMessage, setLastUserMessage] = useState<string>('');
  
  // Use the custom hook for chat meta summaries
  const { data: attachedMetaSummaries = [], isLoading: metaSummariesLoading, refetch: refetchMetaSummaries } = useMetaSummariesForChat(chatId);
  
  // Use the custom hook for handling chat messages, passing the chatId
  const { 
    messages, 
    isLoading, 
    addMessage, 
    addSystemMessage, 
    addAssistantMessage,
    getAIResponse
  } = useChatMessages(initialMessage, chatId);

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
      setLastUserMessage(message); // Store the message for retry purposes
      await addMessage(message);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send your message. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Handle retrying a failed message
  const handleRetry = useCallback(async () => {
    if (!lastUserMessage) {
      toast({
        title: "Cannot retry",
        description: "No previous message found to retry.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Use the stored last message for retry
      await addMessage(lastUserMessage);
      toast({
        title: "Retrying message",
        description: "Sending your message again.",
      });
    } catch (error) {
      console.error('Error retrying message:', error);
      toast({
        title: "Error",
        description: "Failed to retry your message. Please try again later.",
        variant: "destructive",
      });
    }
  }, [lastUserMessage, addMessage]);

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
    <div className={`flex flex-col h-full ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`}>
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
      />
      
      {/* Messages area component */}
      <MessageList 
        messages={messages} 
        isLoading={isLoading}
        onRetry={handleRetry}
      />
      
      {/* Input area component */}
      <ChatInput 
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        attachedNotesCount={attachedNotes.length + attachedMetaSummaries.length}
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
