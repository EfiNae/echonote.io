import React, { useState } from 'react';
import { motion } from 'framer-motion';
import ChatInput from '@/components/shared/ChatInput';
import { Loader2 } from 'lucide-react';
import { PersonaType, DEFAULT_PERSONA } from '@/types/personas';
import { usePersonaSuggestions } from '@/hooks/usePersonaSuggestions';

interface EmptyChatProps {
  onSendMessage: (message: string, personaId?: string) => void;
  isLoading: boolean;
  setInputValue: (value: string) => void;
  inputValue: string;
  onToggleSidebar?: () => void;
}

const EmptyChat: React.FC<EmptyChatProps> = ({
  onSendMessage,
  isLoading,
  setInputValue,
  inputValue,
  onToggleSidebar
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<PersonaType>(DEFAULT_PERSONA);

  // Fetch suggestions for selected persona
  const { suggestions, isLoading: loadingSuggestions } = usePersonaSuggestions(selectedPersona);

  // Handle message submission with immediate feedback
  const handleSendMessage = async (message: string) => {
    if (isLoading || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSendMessage(message, selectedPersona);
    } finally {
      // We'll keep this true since we're navigating away
      // setIsSubmitting(false);
    }
  };

  return (
    <div className="relative h-full flex flex-col justify-between overflow-hidden bg-background">
      {/* Empty state content */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-8">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="text-center max-w-2xl mx-auto w-full"
        >
          <div className="p-8 md:p-10 rounded-3xl bg-card/50 backdrop-blur-sm shadow-lg border border-border/50">
            {/* Icon or visual element */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, duration: 0.4, type: 'spring' }}
              className="inline-flex items-center justify-center w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20"
            >
              <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </motion.div>

            <h2 className="font-display text-3xl font-semibold mb-3 text-foreground tracking-tight">
              Start a Conversation
            </h2>
            <p className="mb-8 text-muted-foreground font-body text-lg leading-relaxed">
              Ask a question or choose a suggestion below to begin brainstorming
            </p>

            <div className="space-y-3">
              {/* Show loading state while fetching suggestions */}
              {loadingSuggestions ? (
                <div className="flex justify-center py-12">
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <span className="font-ui text-sm text-muted-foreground">Loading suggestions...</span>
                  </div>
                </div>
              ) : (
                /* Clickable prompt suggestions with refined styling */
                suggestions.map((prompt, index) => (
                  <motion.button
                    key={index}
                    onClick={() => setInputValue(prompt)}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.05, duration: 0.3 }}
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.99 }}
                    className="group relative w-full"
                  >
                    {/* Subtle glow effect on hover */}
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/15 via-primary/20 to-primary/15 rounded-xl opacity-0 group-hover:opacity-100 blur-sm transition-all duration-normal" />

                    {/* Prompt content */}
                    <div className="relative flex items-start p-4 rounded-xl bg-surface/60 backdrop-blur-sm border border-border/40 group-hover:border-primary/30 group-hover:bg-surface/80 text-left transition-all duration-fast shadow-sm group-hover:shadow-md">
                      {/* Subtle accent indicator */}
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-primary/30 to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-normal" />

                      <div className="pl-3 font-body text-[15px] text-muted-foreground group-hover:text-foreground transition-colors duration-fast leading-relaxed">
                        "{prompt}"
                      </div>
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Input box at the bottom */}
      <div className="w-full mt-auto">
        {isSubmitting ? (
          <div className="p-6 bg-card/95 backdrop-blur-sm border-t border-border/60 flex justify-center items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="font-ui text-sm text-muted-foreground">
              Creating your brainstorming session...
            </span>
          </div>
        ) : (
          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            attachedNotesCount={0}
            selectedPersona={selectedPersona}
            onPersonaChange={setSelectedPersona}
            animated={false}
            value={inputValue}
            onValueChange={setInputValue}
          />
        )}
      </div>
    </div>
  );
};

export default EmptyChat;
