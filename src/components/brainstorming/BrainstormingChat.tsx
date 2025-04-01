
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
  
  // Use the custom hook for handling chat messages, passing the chatId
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
          
          // Build the note context string
          const contextString = notes.map((note, i) => 
            `Note ${i+1} - ${note.title}:\n${note.summary || note.content || "No content"}`
          ).join('\n\n');
          
          setNoteContext(contextString);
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
      
      // Add a system message with context from the notes (hidden from UI)
      const contextMessage = `New notes attached for context:\n\n${newNotes.map((note, i) => 
        `Note ${attachedNotes.length + i + 1}: ${note.title}\n${note.summary || note.content || "No content"}`
      ).join('\n\n')}`;
      
      addSystemMessage(contextMessage);
      
      // Add AI response acknowledging the added context
      setTimeout(() => {
        addAssistantMessage("I've received the additional context from your notes. I'll keep this information in mind during our brainstorming session. How would you like to proceed?");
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
