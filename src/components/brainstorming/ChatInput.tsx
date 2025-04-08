
import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Send, Plus, Mic, MicOff, StopCircle } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface ChatInputProps {
  onSendMessage: (message: string) => Promise<void>;
  isLoading: boolean;
  isStreaming?: boolean;
  onCancelStreaming?: () => void;
  attachedNotesCount?: number;
  suggestedActions?: string[];
  onSuggestedActionClick?: (action: string) => void;
}

const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  isStreaming = false,
  onCancelStreaming,
  attachedNotesCount = 0,
  suggestedActions = [],
  onSuggestedActionClick
}) => {
  const [message, setMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      const messageToSend = message;
      setMessage('');
      await onSendMessage(messageToSend);
    }
  };

  // Handle message input change
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    
    // Auto-resize the textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  };

  // Handle keyboard shortcuts (Enter to send, Shift+Enter for new line)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Reset textarea height when message is sent
  useEffect(() => {
    if (message === '' && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [message]);

  // Toggle voice recording (placeholder for future implementation)
  const toggleRecording = () => {
    setIsRecording(!isRecording);
    // Voice recording functionality would be implemented here
  };

  // Handle suggested action click
  const handleActionClick = (action: string) => {
    if (onSuggestedActionClick) {
      onSuggestedActionClick(action);
    } else {
      setMessage(action);
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }
  };

  return (
    <div className={`border-t ${isDarkMode ? 'border-gray-700 bg-[#1A1F2C]' : 'border-gray-200 bg-white'} px-4 pt-2 pb-3`}>
      {/* Suggested actions */}
      {suggestedActions.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {suggestedActions.map((action, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              className={`${isDarkMode ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'} text-xs rounded-full`}
              onClick={() => handleActionClick(action)}
            >
              <Plus className="w-3 h-3 mr-1" />
              {action}
            </Button>
          ))}
        </div>
      )}
      
      {/* Note attachment status indicator */}
      {attachedNotesCount > 0 && (
        <div className={`mb-2 text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          {attachedNotesCount} {attachedNotesCount === 1 ? 'item' : 'items'} attached to this chat
        </div>
      )}
      
      {/* Input form */}
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <div className={`relative flex-1 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'} transition-all`}>
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            disabled={isLoading}
            className={`w-full p-3 pr-10 max-h-[150px] ${
              isDarkMode ? 'bg-gray-800 text-white placeholder-gray-400' : 'bg-gray-100 text-gray-900 placeholder-gray-500'
            } rounded-lg resize-none overflow-auto focus:outline-none focus:ring-1 focus:ring-primary transition-all`}
            rows={1}
          />
        </div>

        {/* Action buttons */}
        <div className="flex items-center">
          {/* Voice recording button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleRecording}
            className={`rounded-full ${isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}
            disabled={isLoading}
          >
            {isRecording ? (
              <MicOff className={isDarkMode ? 'text-red-400' : 'text-red-500'} />
            ) : (
              <Mic className={isDarkMode ? 'text-gray-300' : 'text-gray-600'} />
            )}
          </Button>

          {/* Cancel streaming button or Send button */}
          {isStreaming && onCancelStreaming ? (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancelStreaming}
              className={`rounded-full ${isDarkMode ? 'text-red-400 hover:bg-gray-800' : 'text-red-500 hover:bg-gray-200'}`}
            >
              <StopCircle className="mr-1" />
              Stop
            </Button>
          ) : (
            <Button
              type="submit"
              variant={message.trim() ? "default" : "ghost"}
              size="icon"
              className="rounded-full"
              disabled={!message.trim() || isLoading}
            >
              <Send />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
};

export default ChatInput;
