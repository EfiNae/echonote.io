
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

interface EmptyChatProps {
  onSendMessage: (message: string) => Promise<void>;
  isLoading: boolean;
  inputValue?: string;
  setInputValue?: (value: string) => void;
}

const EmptyChat: React.FC<EmptyChatProps> = ({ 
  onSendMessage, 
  isLoading,
  inputValue = '',
  setInputValue
}) => {
  const [message, setMessage] = useState(inputValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isSending, setIsSending] = useState(false);

  console.log("EmptyChat render:", { 
    message, 
    inputValue, 
    isLoading, 
    isSending 
  });

  // Update local state when props change
  useEffect(() => {
    if (message !== inputValue) {
      console.log("EmptyChat updating message from props:", { 
        currentMessage: message,
        newInputValue: inputValue 
      });
      setMessage(inputValue);
    }
  }, [inputValue, message]);

  // Sync local state with parent state
  useEffect(() => {
    if (setInputValue && message !== inputValue) {
      console.log("EmptyChat syncing message to parent:", { 
        message, 
        currentInputValue: inputValue 
      });
      setInputValue(message);
    }
  }, [message, setInputValue, inputValue]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
  };

  const handleSend = async () => {
    if (message.trim() && !isLoading && !isSending) {
      console.log("EmptyChat sending message:", message);
      try {
        setIsSending(true);
        const messageCopy = message.trim(); // Create a copy before resetting
        setMessage(''); // Reset message immediately for better UX
        
        console.log("EmptyChat awaiting parent onSendMessage with:", messageCopy);
        // Wait for the parent component to process the message
        await onSendMessage(messageCopy);
        console.log("EmptyChat parent onSendMessage complete");
      } catch (error) {
        console.error("Error sending message from EmptyChat:", error);
        // Restore message if there was an error
        setMessage(message);
      } finally {
        setIsSending(false);
      }
    } else {
      console.log("EmptyChat send conditions not met:", {
        messageEmpty: !message.trim(),
        isLoading,
        isSending
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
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
  }, [message]);

  return (
    <div className="flex flex-col h-full justify-center items-center px-4 dark:bg-gray-900 dark:text-white">
      <div className="w-full max-w-xl text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">What can I help with?</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Share your thoughts, ideas, or questions, and I'll help you organize and develop them.
        </p>
      </div>

      <div className="w-full max-w-xl">
        <div className="relative rounded-lg border shadow-sm bg-white dark:bg-gray-800 dark:border-gray-700">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="min-h-[52px] max-h-[200px] py-3 px-4 w-full border-0 focus-visible:ring-0 resize-none dark:bg-gray-800 dark:text-white"
            rows={1}
            disabled={isLoading || isSending}
          />
          <Button 
            onClick={handleSend}
            disabled={!message.trim() || isLoading || isSending}
            className="absolute right-2 bottom-2"
            size="sm"
            variant={message.trim() ? "default" : "ghost"}
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Send message</span>
          </Button>
        </div>
        <div className="mt-2 text-xs text-center text-gray-500 dark:text-gray-400">
          {isLoading || isSending ? 'Creating new chat...' : 'AI-powered brainstorming assistant. Press Enter to send.'}
        </div>
      </div>
    </div>
  );
};

export default EmptyChat;
