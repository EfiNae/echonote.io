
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
}

export const BrainstormingChat: React.FC<BrainstormingChatProps> = ({ 
  chatId, 
  title, 
  noteIds = []
}) => {
  const { addNotesToChat, fetchNotesForChat, updateChat } = useBrainstormingChats();
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  
  // Use the custom hook for handling chat messages
  const { 
    messages, 
    isLoading, 
    addMessage, 
    addSystemMessage, 
    addAssistantMessage, 
    resetChat, 
    hasLoadedMessages 
  } = useChatMessages(chatId);

  console.log("BrainstormingChat rendering:", { 
    chatId, 
    messagesCount: messages.length,
    hasLoadedMessages
  });

  // Load attached notes when component mounts or chat changes
  useEffect(() => {
    let isMounted = true; // Add a flag to prevent state updates after unmount
    
    const loadAttachedNotes = async () => {
      if (noteIds && noteIds.length > 0) {
        try {
          const notes = await fetchNotesForChat(noteIds);
          
          // Only update state if component is still mounted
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
    
    // Cleanup function to set mounted flag to false when unmounting
    return () => {
      isMounted = false;
    };
  }, [noteIds, fetchNotesForChat, chatId]);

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
        
        await addSystemMessage(contextMessage);
        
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
    <div className="flex flex-col h-full bg-white dark:bg-gray-800">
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
