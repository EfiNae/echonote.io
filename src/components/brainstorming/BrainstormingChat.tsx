
import React, { useState, useEffect } from 'react';
import { toast } from "@/hooks/use-toast";
import { AttachNotesModal } from './AttachNotesModal';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { Note } from '@/types/notes';
import { MetaSummary } from '@/types/meta-summary';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import { useChatMessages } from '@/hooks/useChatMessages';
import { useTheme } from "@/contexts/ThemeContext";
import { AttachMetaSummariesModal } from './AttachMetaSummariesModal';
import { addMetaSummaryToChat, fetchMetaSummariesForChat, removeMetaSummaryFromChat } from '@/services/metaSummaryIntegrationService';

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
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [isAttachMetaSummariesModalOpen, setIsAttachMetaSummariesModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const [attachedMetaSummaries, setAttachedMetaSummaries] = useState<MetaSummary[]>([]);
  
  // Use the custom hook for handling chat messages, passing the chatId
  const { 
    messages, 
    isLoading, 
    addMessage, 
    addSystemMessage, 
    addAssistantMessage 
  } = useChatMessages(initialMessage, chatId);

  // Load attached notes and meta-summaries when component mounts or chatId changes
  useEffect(() => {
    const loadAttachedItems = async () => {
      if (chatId) {
        try {
          // Load notes
          const notes = await fetchNotesForChat(chatId);
          console.log(`Loaded ${notes.length} attached notes for chat ${chatId}`);
          setAttachedNotes(notes);
          
          // Load meta-summaries
          const metaSummaries = await fetchMetaSummariesForChat(chatId);
          console.log(`Loaded ${metaSummaries.length} attached meta-summaries for chat ${chatId}`);
          setAttachedMetaSummaries(metaSummaries);
        } catch (error) {
          console.error('Error loading attached items:', error);
        }
      } else {
        setAttachedNotes([]);
        setAttachedMetaSummaries([]);
      }
    };
    
    loadAttachedItems();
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
  
  const handleAttachMetaSummaries = async (selectedMetaSummaryIds: string[]) => {
    try {
      if (selectedMetaSummaryIds.length === 0) return;
      
      // Add meta-summaries to the chat
      for (const metaSummaryId of selectedMetaSummaryIds) {
        await addMetaSummaryToChat({ chatId, metaSummaryId });
      }
      
      // Reload the attached meta-summaries
      const updatedMetaSummaries = await fetchMetaSummariesForChat(chatId);
      setAttachedMetaSummaries(updatedMetaSummaries);
      
      // Get only the newly added meta-summaries
      const newMetaSummaries = updatedMetaSummaries.filter(metaSummary => 
        selectedMetaSummaryIds.includes(metaSummary.id)
      );
      
      // Create a system message with context (titles only)
      const contextMessage = `New meta-summaries attached to the conversation: ${newMetaSummaries.map(ms => ms.title).join(', ')}`;
      
      // Add a system message (hidden from UI) to inform the AI about attached meta-summaries
      addSystemMessage(contextMessage);
      
      // Add contents of meta-summaries as system context
      for (const metaSummary of newMetaSummaries) {
        addSystemMessage(`Content of meta-summary "${metaSummary.title}":\n${metaSummary.content}`);
      }
      
      // Add AI response acknowledging the added meta-summaries
      setTimeout(() => {
        addAssistantMessage("I've received the meta-summaries you've attached. I'll incorporate this synthesized information into our discussion.");
      }, 1000);
      
      // Show success message
      toast({
        title: "Meta-Summaries attached",
        description: `${selectedMetaSummaryIds.length} meta-summary(s) attached to this chat.`,
      });
    } catch (error) {
      console.error('Error attaching meta-summaries:', error);
      toast({
        title: "Error",
        description: "Failed to attach meta-summaries to this chat.",
        variant: "destructive",
      });
    }
  };
  
  const handleDetachMetaSummary = async (metaSummaryId: string) => {
    try {
      await removeMetaSummaryFromChat(chatId, metaSummaryId);
      
      // Update the attached meta-summaries list
      setAttachedMetaSummaries(prev => prev.filter(ms => ms.id !== metaSummaryId));
      
      // Add a system message about the removed meta-summary
      const removedMetaSummary = attachedMetaSummaries.find(ms => ms.id === metaSummaryId);
      if (removedMetaSummary) {
        addSystemMessage(`Meta-summary "${removedMetaSummary.title}" has been removed from the conversation.`);
      }
      
      toast({
        title: "Meta-Summary removed",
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
        onAttachMetaSummaries={() => setIsAttachMetaSummariesModalOpen(true)}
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
      
      {/* Attach Meta-Summaries Modal */}
      <AttachMetaSummariesModal
        isOpen={isAttachMetaSummariesModalOpen}
        onClose={() => setIsAttachMetaSummariesModalOpen(false)}
        onAttach={handleAttachMetaSummaries}
        existingMetaSummaryIds={attachedMetaSummaries.map(ms => ms.id)}
        maxMetaSummaries={3}
      />
    </div>
  );
};
