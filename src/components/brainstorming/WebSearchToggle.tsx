import React from 'react';
import { Search, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useWebSearchToggle } from '@/hooks/chat/useWebSearchToggle';
import { useTheme } from '@/contexts/ThemeContext';

interface WebSearchToggleProps {
  chatId: string;
}

/**
 * WebSearchToggle component - Displays and controls web search setting for a chat
 *
 * This toggle allows users to enable/disable web search for the current chat.
 * The state is determined by:
 * 1. Chat-level override (if set)
 * 2. User profile default (if chat override not set)
 * 3. False (system default)
 */
const WebSearchToggle: React.FC<WebSearchToggleProps> = ({ chatId }) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { enabled, isLoading, toggle } = useWebSearchToggle(chatId);

  const handleToggle = async () => {
    try {
      await toggle();
    } catch (error) {
      console.error('Failed to toggle web search:', error);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={enabled ? 'default' : 'outline'}
            size="icon"
            onClick={handleToggle}
            disabled={isLoading}
            className={`relative transition-all duration-200 ${
              enabled
                ? 'bg-primary text-primary-foreground shadow-md hover:shadow-lg'
                : 'hover:bg-muted'
            }`}
            aria-label={`Web search is ${enabled ? 'enabled' : 'disabled'}`}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                {/* Glow effect when enabled */}
                {enabled && (
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/60 to-primary/40 rounded-md opacity-70 blur transition-opacity duration-200" />
                )}
                <Search className={`h-5 w-5 relative z-10 ${enabled ? 'text-primary-foreground' : ''}`} />
              </>
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs max-w-[250px]">
            <p className="font-medium">{enabled ? 'Web Search: ON' : 'Web Search: OFF'}</p>
            <p className="text-muted-foreground mt-1">
              {enabled
                ? 'AI will search the web for current information'
                : 'AI will respond using its knowledge only'}
            </p>
            {!enabled && (
              <div className="mt-2 pt-2 border-t border-border/50 flex items-start gap-1.5">
                <Info className="h-3 w-3 mt-0.5 flex-shrink-0 text-muted-foreground" />
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Keeping web search off makes conversations faster and smoother
                </p>
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default WebSearchToggle;
