/* ==========================================================================
   ChatInput - Unified Chat Input Component
   Consolidates duplicate ChatInput implementations with design system support
   ========================================================================== */

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowUp, Loader2, Paperclip } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useTheme } from '@/contexts/ThemeContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { PersonaType } from '@/types/personas';
import PersonaSelector from '@/components/brainstorming/PersonaSelector';
import { AIModelSwitcher } from '@/components/brainstorming/AIModelSwitcher';
import { cn } from '@/lib/utils';

/* ==========================================================================
   Types
   ========================================================================== */

export interface ChatInputProps {
  /** Handler called when user sends a message */
  onSendMessage: (message: string) => void;
  /** Whether the chat is currently processing/loading */
  isLoading: boolean;
  /** Number of attached notes to display */
  attachedNotesCount?: number;
  /** Handler for attach button click (shows attach button if provided) */
  onAttachClick?: () => void;
  /** Handler for sidebar toggle (used in some contexts) */
  onToggleSidebar?: () => void;
  /** Currently selected persona */
  selectedPersona?: PersonaType;
  /** Handler for persona change */
  onPersonaChange?: (persona: PersonaType) => void;
  /** Visual variant */
  variant?: 'default' | 'minimal' | 'floating';
  /** Whether to show entrance animation */
  animated?: boolean;
  /** Placeholder text */
  placeholder?: string;
  /** Whether to show the persona selector */
  showPersonaSelector?: boolean;
  /** Additional class names */
  className?: string;
  /** Optional external value control (for controlled component) */
  value?: string;
  /** Optional external value change handler (for controlled component) */
  onValueChange?: (value: string) => void;
}

/* ==========================================================================
   Component
   ========================================================================== */

const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  attachedNotesCount = 0,
  onAttachClick,
  onToggleSidebar,
  selectedPersona = 'general',
  onPersonaChange,
  variant = 'default',
  animated = true,
  placeholder = 'Type your message here...',
  showPersonaSelector = true,
  className,
  value: externalValue,
  onValueChange,
}) => {
  // Use internal state only if not controlled
  const [internalValue, setInternalValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { resolvedMode } = useTheme();
  const isDarkMode = resolvedMode === 'dark';
  const isMobile = useIsMobile();

  // Determine if component is controlled
  const isControlled = externalValue !== undefined;
  const inputValue = isControlled ? externalValue : internalValue;

  /* ==========================================================================
     Handlers
     ========================================================================== */

  // Handle value changes
  const handleValueChange = (newValue: string) => {
    if (isControlled) {
      onValueChange?.(newValue);
    } else {
      setInternalValue(newValue);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const messageToSend = inputValue.trim();
      handleValueChange('');
      await onSendMessage(messageToSend);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  /* ==========================================================================
     Effects
     ========================================================================== */

  // Auto-resize textarea as user types
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  // Focus textarea after sending
  useEffect(() => {
    if (!isLoading && !isSubmitting && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isLoading, isSubmitting]);

  /* ==========================================================================
     Render Helpers
     ========================================================================== */

  const isDisabled = isLoading || isSubmitting;
  const canSend = inputValue.trim().length > 0 && !isDisabled;

  // Helper text based on state
  const getHelperText = () => {
    if (attachedNotesCount > 0) {
      return (
        <span className="font-medium flex items-center gap-1.5">
          <Paperclip className="h-3.5 w-3.5" />
          {attachedNotesCount} note{attachedNotesCount !== 1 ? 's' : ''} attached - AI has full access
        </span>
      );
    }
    return 'Press Enter to send';
  };

  /* ==========================================================================
     Styles using design tokens
     ========================================================================== */

  const containerStyles = cn(
    'p-6 border-t transition-colors duration-normal',
    'bg-background/95 backdrop-blur-sm border-border/60',
    className
  );

  const inputWrapperStyles = cn(
    'flex items-center border-2 rounded-2xl px-4 py-3 transition-all duration-normal',
    'bg-card border-border/40 shadow-sm',
    'hover:border-border/60',
    'focus-within:border-primary/50 focus-within:shadow-lg focus-within:shadow-primary/10'
  );

  const textareaStyles = cn(
    'min-h-[42px] max-h-[120px] py-1 px-2 w-full border-0',
    'focus-visible:ring-0 resize-none bg-transparent',
    'font-body text-base leading-relaxed',
    'text-foreground placeholder:text-muted-foreground/60 placeholder:italic'
  );

  const sendButtonStyles = cn(
    'ml-2 rounded-xl h-10 w-10 p-0 flex items-center justify-center',
    'bg-gradient-to-br from-primary to-primary-hover text-primary-foreground',
    'shadow-md shadow-primary/20',
    'transition-all duration-fast',
    'hover:scale-105 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5',
    'active:scale-95',
    'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:translate-y-0'
  );

  const helperTextStyles = cn('text-sm font-ui text-muted-foreground/80');

  /* ==========================================================================
     Render
     ========================================================================== */

  const content = (
    <div className={containerStyles}>
      <div className="w-full">
        {/* Input Row */}
        <div className={inputWrapperStyles}>
          {/* Attach Button (optional) */}
          {!isMobile && onAttachClick && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onAttachClick}
              className="text-muted-foreground hover:text-primary transition-colors duration-fast"
              type="button"
              disabled={isDisabled}
              aria-label="Attach notes"
            >
              <Paperclip className="h-5 w-5" />
            </Button>
          )}

          {/* Textarea */}
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => handleValueChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={textareaStyles}
            rows={1}
            disabled={isDisabled}
            aria-label="Message input"
          />

          {/* Send Button */}
          {isSubmitting ? (
            <div className="ml-2 p-2">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Button
              onClick={handleSendMessage}
              disabled={!canSend}
              className={sendButtonStyles}
              type="button"
              aria-label="Send message"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Footer Row */}
        <div className="flex items-center justify-between mt-2">
          {/* Persona Selector + AI Model Switcher */}
          <div className="flex items-center gap-2">
            {showPersonaSelector && onPersonaChange ? (
              <>
                <PersonaSelector
                  selectedPersona={selectedPersona}
                  onPersonaChange={onPersonaChange}
                  disabled={isDisabled}
                />
                {/* Show AI Model Switcher only for code_tester persona */}
                {selectedPersona === 'code_tester' && (
                  <AIModelSwitcher disabled={isDisabled} />
                )}
              </>
            ) : (
              <div /> // Spacer
            )}
          </div>

          {/* Helper Text */}
          <p className={helperTextStyles}>{getHelperText()}</p>
        </div>
      </div>
    </div>
  );

  // Wrap with animation if enabled
  if (animated) {
    return (
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.3, ease: 'easeOut' }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
};

export default ChatInput;
