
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
import { AttachMetaSummaryModal } from './AttachMetaSummaryModal';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { MetaSummary } from '@/services/metaSummaryService';
import { supabase } from '@/integrations/supabase/client';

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

  // Fetch meta-summary discussion prompt from the database
  const fetchMetaSummaryDiscussionPrompt = async (): Promise<string> => {
    try {
      const { data, error } = await supabase
        .from('system_prompts')
        .select('content')
        .eq('id', 'metaSummaryDiscussion')
        .single();
      
      if (error) {
        console.error('Error fetching meta-summary discussion prompt:', error);
        return `
You are an AI Brainstorming Assistant.
The user just attached a meta-summary. Immediately:
1. Briefly restate key points of the meta-summary in your own words (1-2 sentences).
2. Provide at least three creative directions or action steps for deeper brainstorming based on the meta-summary content.
3. Ask a thought-provoking question that encourages the user to explore one of these directions further.

Be specific, actionable, and creative. The user is counting on your guidance to make the most of this meta-summary.`;
      }
      
      return data.content;
    } catch (error) {
      console.error('Error in fetchMetaSummaryDiscussionPrompt:', error);
      return `
You are an AI Brainstorming Assistant.
The user just attached a meta-summary. Immediately:
1. Briefly restate key points of the meta-summary in your own words (1-2 sentences).
2. Provide at least three creative directions or action steps for deeper brainstorming based on the meta-summary content.
3. Ask a thought-provoking question that encourages the user to explore one of these directions further.

Be specific, actionable, and creative. The user is counting on your guidance to make the most of this meta-summary.`;
    }
  };

  // Function to trigger the meta-summary discussion with AI
  const triggerMetaSummaryDiscussion = async (metaSummary: MetaSummary) => {
    try {
      console.log("Triggering meta-summary discussion for:", metaSummary.title);
      
      // Fetch the system prompt
      const systemPrompt = await fetchMetaSummaryDiscussionPrompt();
      
      // Call the chat-completion edge function with the specialized system prompt and meta-summary content
      const { data, error } = await supabase.functions.invoke('chat-completion', {
        body: { 
          messages: [
            { role: "user", content: metaSummary.content }
          ],
          metaSummaryDiscussion: true,
          systemPrompt
        }
      });
      
      if (error) {
        console.error('Error getting meta-summary discussion:', error);
        throw error;
      }
      
      if (!data || !data.response) {
        console.error('Invalid response format from AI assistant:', data);
        throw new Error('Received invalid response format');
      }
      
      // Add the AI's creative suggestions as an assistant message
      addAssistantMessage(data.response);
    } catch (error) {
      console.error('Error triggering meta-summary discussion:', error);
      
      // Add a fallback message if there's an error
      addAssistantMessage(
        "I've received the meta-summary information. Let me think about some creative directions we could explore with this content..."
      );
      
      toast({
        title: "Notice",
        description: "The AI had trouble generating detailed suggestions. Using basic response instead.",
        variant: "default",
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
      const updatedMetaSummaries = await refetchMetaSummaries();
      const metaSummaries = updatedMetaSummaries.data || [];
      
      // Create a system message with the meta-summary titles
      const contextMessage = `New meta-summaries attached to the conversation: ${metaSummaries
        .filter(ms => selectedMetaSummaryIds.includes(ms.id))
        .map(ms => ms.title)
        .join(', ')}`;
      
      // Add a system message to inform the AI about attached meta-summaries
      addSystemMessage(contextMessage);
      
      // For the newly attached meta-summaries, add their content as context in a system message
      // and trigger the discussion
      for (const metaSummaryId of selectedMetaSummaryIds) {
        const metaSummary = metaSummaries.find(ms => ms.id === metaSummaryId);
        if (metaSummary) {
          addSystemMessage(`Meta-summary "${metaSummary.title}":\n${metaSummary.content}`);
          
          // Trigger the meta-summary discussion with AI
          await triggerMetaSummaryDiscussion(metaSummary);
        }
      }
      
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
