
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
  const { addNotesToChat, fetchNotesForChat } = useBrainstormingChats();
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [noteContext, setNoteContext] = useState<string>('');
  
  // Use the custom hook for handling chat messages, passing the chatId and noteContext
  const { 
    messages, 
    isLoading, 
    addMessage, 
    addSystemMessage, 
    addAssistantMessage 
  } = useChatMessages(initialMessage, chatId);

  // Load attached notes when component mounts or noteIds change
  useEffect(() => {
    const loadAttachedNotes = async () => {
      if (noteIds && noteIds.length > 0) {
        try {
          const notes = await fetchNotesForChat(noteIds);
          setAttachedNotes(notes);
          
          // Build a more detailed note context string
          const contextString = notes.map((note, i) => 
            `Note ${i+1} - ${note.title}:\n${note.summary || note.content || "No content"}`
          ).join('\n\n');
          
          setNoteContext(contextString);
          console.log("Note context updated with", notes.length, "notes");
        } catch (error) {
          console.error('Error loading attached notes:', error);
        }
      } else {
        setAttachedNotes([]);
        setNoteContext('');
      }
    };
    
    loadAttachedNotes();
  }, [noteIds, fetchNotesForChat]);

  // Handle sending messages with note context
  const handleSendMessage = async (message: string) => {
    try {
      // Pass the note context to addMessage
      await addMessage(message, noteContext);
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
      // Max limit is checked in the modal component
      await addNotesToChat({ chatId, noteIds: selectedNoteIds });
      
      // Fetch the newly attached notes
      const newNotes = await fetchNotesForChat(selectedNoteIds);
      setAttachedNotes(prev => [...prev, ...newNotes]);
      
      // Update note context
      const updatedNotes = [...attachedNotes, ...newNotes];
      const contextString = updatedNotes.map((note, i) => 
        `Note ${i+1} - ${note.title}:\n${note.summary || note.content || "No content"}`
      ).join('\n\n');
      
      setNoteContext(contextString);
      console.log("Updated note context after attaching", newNotes.length, "new notes");
      
      // Add a system message with context from the notes (hidden from UI)
      const contextMessage = `New notes attached for context:\n\n${newNotes.map((note, i) => 
        `Note ${attachedNotes.length + i + 1}: ${note.title}\n${note.summary || note.content || "No content"}`
      ).join('\n\n')}`;
      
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
      
      // Add AI response acknowledging the added context
      setTimeout(() => {
        if (responseLanguage === "he") {
          addAssistantMessage("קיבלתי את המידע הנוסף מההערות שלך. אשמור על המידע הזה במהלך שיחת הסיעור שלנו. איך תרצה להמשיך?");
        } else {
          addAssistantMessage("I've received the additional context from your notes. I'll keep this information in mind during our brainstorming session. How would you like to proceed?");
        }
      }, 1000);
    } catch (error) {
      console.error('Error attaching notes:', error);
      toast({
        title: "Error",
        description: "Failed to attach notes to this chat.",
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
        attachedNotesCount={attachedNotes.length}
        maxNotes={3}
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
        attachedNotesCount={attachedNotes.length}
      />

      {/* Attach Notes Modal */}
      <AttachNotesModal
        isOpen={isAttachModalOpen}
        onClose={() => setIsAttachModalOpen(false)}
        onAttach={handleAttachNotes}
        existingNoteIds={noteIds}
        maxNotes={3}
      />
    </div>
  );
};
