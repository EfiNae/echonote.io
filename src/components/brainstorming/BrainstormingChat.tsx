
import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Paperclip, Send } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { AttachNotesModal } from './AttachNotesModal';
import { useBrainstormingChats } from '@/hooks/useBrainstormingChats';
import { Note } from '@/types/notes';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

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
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your AI assistant. Let's brainstorm some ideas together. What topic would you like to explore today?" }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachedNotes, setAttachedNotes] = useState<Note[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [initialMessageProcessed, setInitialMessageProcessed] = useState(false);

  // Process initial message if provided
  useEffect(() => {
    const processInitialMessage = async () => {
      if (initialMessage && !initialMessageProcessed) {
        setInitialMessageProcessed(true);
        
        // Add user message
        const userMessage = { role: 'user' as const, content: initialMessage };
        setMessages(prev => [...prev, userMessage]);
        
        // Simulate AI response
        setIsLoading(true);
        setTimeout(() => {
          try {
            const aiResponse = {
              role: 'assistant' as const,
              content: `I've noted your thoughts on "${initialMessage}". Let's explore that further. What specific aspects would you like to develop?`
            };
            setMessages(prev => [...prev, aiResponse]);
            setIsLoading(false);
          } catch (error) {
            console.error('Error generating response for initial message:', error);
            setIsLoading(false);
          }
        }, 1000);
      }
    };
    
    processInitialMessage();
  }, [initialMessage, initialMessageProcessed]);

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

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleAttachNotes = async (selectedNoteIds: string[]) => {
    try {
      await addNotesToChat({ chatId, noteIds: selectedNoteIds });
      
      // Fetch the newly attached notes
      const newNotes = await fetchNotesForChat(selectedNoteIds);
      setAttachedNotes(prev => [...prev, ...newNotes]);
      
      // Add a system message with context from the notes
      if (newNotes.length > 0) {
        const contextMessage = {
          role: 'system' as const,
          content: `I've added ${newNotes.length} note(s) for context:\n\n${newNotes.map((note, i) => 
            `Note ${i+1}: ${note.title}\n${note.summary || note.content || "No content"}`
          ).join('\n\n')}`
        };
        
        setMessages(prev => [...prev, contextMessage]);
        
        // Add AI response acknowledging the added context
        setTimeout(() => {
          const aiResponse = {
            role: 'assistant' as const,
            content: `I've received the additional context from your notes. I'll keep this information in mind during our brainstorming session. How would you like to proceed?`
          };
          setMessages(prev => [...prev, aiResponse]);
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

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    
    const userMessage = { role: 'user' as const, content: inputValue.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    
    // Simulate AI response - this would be replaced with actual API call
    setTimeout(() => {
      try {
        const aiResponse = { 
          role: 'assistant' as const, 
          content: `I've noted your thoughts on "${userMessage.content}". Let's explore that further. What specific aspects would you like to develop?` 
        };
        setMessages(prev => [...prev, aiResponse]);
        setIsLoading(false);
        
        // Focus back on textarea after sending
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      } catch (error) {
        console.error('Error generating response:', error);
        setIsLoading(false);
        toast({
          title: "Error",
          description: "Failed to generate AI response. Please try again.",
          variant: "destructive",
        });
      }
    }, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Auto-resize textarea as user types
  const resizeTextarea = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  useEffect(() => {
    resizeTextarea();
  }, [inputValue]);

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat header */}
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <h2 className="text-lg font-medium flex-1">{title}</h2>
        <div>
          <Button
            onClick={() => setIsAttachModalOpen(true)}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Paperclip className="h-4 w-4" />
            <span>Attach Notes</span>
          </Button>
        </div>
      </div>
      
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 chat-messages">
        {messages.map((message, index) => {
          // Skip system messages in the UI (they're for context only)
          if (message.role === 'system') return null;
          
          return (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[85%] rounded-lg p-4 ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          );
        })}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg p-4">
              <div className="flex space-x-2">
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      {/* Input area */}
      <div className="border-t p-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-lg border shadow-sm bg-white">
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message here..."
              className="min-h-[52px] max-h-[200px] py-3 px-4 w-full border-0 focus-visible:ring-0 resize-none"
              rows={1}
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="absolute right-2 bottom-2"
              size="sm"
              variant={inputValue.trim() ? "default" : "ghost"}
            >
              <Send className="h-4 w-4" />
              <span className="sr-only">Send message</span>
            </Button>
          </div>
          <div className="mt-2 text-xs text-center text-gray-500">
            AI-powered brainstorming assistant. Press Enter to send.
            {attachedNotes.length > 0 && (
              <span> · {attachedNotes.length} note{attachedNotes.length !== 1 ? 's' : ''} attached for context</span>
            )}
          </div>
        </div>
      </div>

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
