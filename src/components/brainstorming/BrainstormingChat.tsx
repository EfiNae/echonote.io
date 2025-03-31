
import React, { useState, useEffect } from 'react';
import { toast } from "@/hooks/use-toast";
import { AttachNotesModal } from './AttachNotesModal';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { Note } from '@/types/notes';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { useChatMessages } from '@/hooks/useChatMessages';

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
  const { addNotesToChat, fetchNotesForChat } = useBrainstormingChats();
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [processedInitialMessage, setProcessedInitialMessage] = useState(false);
  
  // Use the custom hook for handling chat messages
  const { messages, isLoading, addMessage, addSystemMessage, addAssistantMessage } = useChatMessages(undefined); // Don't pass initialMessage here

  // Effect to add the initial message when first rendered with one
  useEffect(() => {
    console.log("BrainstormingChat mounted, initial message:", initialMessage);
    console.log("Messages count:", messages.length);
    console.log("Processed initial message:", processedInitialMessage);
    
    // Only process the initial message once, when we have it and haven't processed it yet
    if (initialMessage && !processedInitialMessage && messages.length === 1) { // Only the welcome message exists
      console.log("Adding initial message to chat:", initialMessage);
      // Set this first to prevent multiple processing
      setProcessedInitialMessage(true);
      // Add the user's initial message to the chat
      setTimeout(() => {
        addMessage(initialMessage);
      }, 100); // Short delay to ensure state has updated
    }
  }, [initialMessage, messages.length, addMessage, processedInitialMessage]);

  // Reset processed flag when chat ID changes
  useEffect(() => {
    setProcessedInitialMessage(false);
  }, [chatId]);

  // Load attached notes when component mounts
  useEffect(() => {
    const loadAttachedNotes = async () => {
      if (noteIds && noteIds.length > 0) {
        try {
          const notes = await fetchNotesForChat(noteIds);
          setAttachedNotes(notes);
        } catch (error) {
          console.error('Error loading attached notes:', error);
        }
      }
    };
    
    loadAttachedNotes();
  }, [noteIds, fetchNotesForChat]);

  const handleAttachNotes = async (selectedNoteIds: string[]) => {
    try {
      await addNotesToChat({ chatId, noteIds: selectedNoteIds });
      
      // Fetch the newly attached notes
      const newNotes = await fetchNotesForChat(selectedNoteIds);
      setAttachedNotes(prev => [...prev, ...newNotes]);
      
      // Add a system message with context from the notes
      if (newNotes.length > 0) {
        const contextMessage = `I've added ${newNotes.length} note(s) for context:\n\n${newNotes.map((note, i) => 
          `Note ${i+1}: ${note.title}\n${note.summary || note.content || "No content"}`
        ).join('\n\n')}`;
        
        addSystemMessage(contextMessage);
        
        // Add AI response acknowledging the added context
        setTimeout(() => {
          addAssistantMessage("I've received the additional context from your notes. I'll keep this information in mind during our brainstorming session. How would you like to proceed?");
        }, 1000);
      }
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
    <div className="flex flex-col h-full bg-white">
      {/* Chat header component */}
      <ChatHeader 
        title={title} 
        onAttachNotes={() => setIsAttachModalOpen(true)} 
      />
      
      {/* Messages area component */}
      <MessageList 
        messages={messages} 
        isLoading={isLoading} 
      />
      
      {/* Input area component */}
      <ChatInput 
        onSendMessage={addMessage}
        isLoading={isLoading}
        attachedNotesCount={attachedNotes.length}
      />

      {/* Attach Notes Modal */}
      <AttachNotesModal
        isOpen={isAttachModalOpen}
        onClose={() => setIsAttachModalOpen(false)}
        onAttach={handleAttachNotes}
        existingNoteIds={noteIds}
      />
    </div>
  );
};
