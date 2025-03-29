
import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface EmptyChatProps {
  onSendMessage: (message: string) => Promise<void>;
  isLoading?: boolean;
}

const EmptyChat: React.FC<EmptyChatProps> = ({ onSendMessage, isLoading = false }) => {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Auto resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (message.trim() && !isLoading) {
      try {
        await onSendMessage(message);
        setMessage('');
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between">
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-md">
          <h3 className="text-2xl font-medium text-gray-800 mb-2">What can I help with?</h3>
        </div>
      </div>
      <div className="p-4 border-t">
        <form onSubmit={handleSendMessage} className="relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask anything..."
            className="w-full pr-10 resize-none min-h-[56px] max-h-[200px] py-3 px-4 rounded-lg border border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <Button 
            type="submit"
            size="icon"
            className="absolute right-3 bottom-[13px]"
            disabled={!message.trim() || isLoading}
          >
            <Send className="h-5 w-5" />
            <span className="sr-only">Send</span>
          </Button>
        </form>
      </div>
    </div>
  );
};

export default EmptyChat;
