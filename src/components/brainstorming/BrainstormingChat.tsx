
import React, { useState, useEffect } from 'react';
import { toast } from "@/hooks/use-toast";
import { AttachNotesModal } from './AttachNotesModal';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { Note } from '@/types/notes';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { useChatMessages } from '@/hooks/useChatMessages';
import { useTheme } from "@/contexts/ThemeContext";
import { AttachMetaSummariesModal } from './AttachMetaSummariesModal';
import { useMetaSummaryIntegration } from '@/hooks/useMetaSummaryIntegration';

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
    attachedMetaSummaries,
    attachMetaSummary,
    detachMetaSummary 
  } = useMetaSummaryIntegration(chatId);
  
  const [isAttachNotesModalOpen, setIsAttachNotesModalOpen] = useState(false);
  const [isAttachMetaSummaryModalOpen, setIsAttachMetaSummaryModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  
  // Use the custom hook for handling chat messages, passing the chatId
  const { 
    messages, 
    isLoading, 
    addMessage, 
    addSystemMessage, 
    addAssistantMessage 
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

  const handleAttachMetaSummary = async (metaSummaryId: string) => {
    try {
      await attachMetaSummary(metaSummaryId);
      setIsAttachMetaSummaryModalOpen(false);
    } catch (error) {
      console.error('Error attaching meta-summary:', error);
    }
  };

  return (
    <div className={`flex flex-col h-full ${isDarkMode ? 'bg-[#1A1F2C]' : 'bg-gray-50'}`}>
      {/* Chat header component */}
      <ChatHeader 
        title={title} 
        onAttachNotes={() => setIsAttachNotesModalOpen(true)}
        onAttachMetaSummary={() => setIsAttachMetaSummaryModalOpen(true)}
        attachedNotesCount={attachedNotes.length}
        attachedNotes={attachedNotes}
        onDetachNote={handleDetachNote}
        maxNotes={10}
      />
      
      {/* Messages area component */}
      <MessageList 
        messages={messages} 
        isLoading={isLoading} 
      />
      
      {/* Input area component */}
      <ChatInput 
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        attachedNotesCount={attachedNotes.length + attachedMetaSummaries.length}
      />

      {/* Attach Notes Modal */}
      <AttachNotesModal
        isOpen={isAttachNotesModalOpen}
        onClose={() => setIsAttachNotesModalOpen(false)}
        onAttach={handleAttachNotes}
        existingNoteIds={attachedNotes.map(note => note.id)}
        maxNotes={10}
      />

      {/* Attach Meta-Summaries Modal */}
      <AttachMetaSummariesModal
        isOpen={isAttachMetaSummaryModalOpen}
        onClose={() => setIsAttachMetaSummaryModalOpen(false)}
        onAttach={handleAttachMetaSummary}
      />
    </div>
  );
};
