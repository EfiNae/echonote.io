import { motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import { useState, useEffect } from 'react';

interface PartialResponse {
  chatId: string;
  content: string;
  timestamp: number;
  error: string;
}

interface RecoverResponseButtonProps {
  chatId: string;
  onRecover: (content: string) => void;
}

/**
 * RecoverResponseButton - Shows button to recover partial responses from localStorage
 * Appears at top of chat when partial response is detected
 * Only shows for current chat and recent responses (<10 minutes)
 */
export function RecoverResponseButton({ chatId, onRecover }: RecoverResponseButtonProps) {
  const [partialResponse, setPartialResponse] = useState<PartialResponse | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check for partial response on mount and when chatId changes
    const stored = localStorage.getItem('partial-stream-response');
    if (stored) {
      try {
        const parsed: PartialResponse = JSON.parse(stored);

        // Only show if matches current chat and is recent (< 10 minutes)
        const isRecent = Date.now() - parsed.timestamp < 600000; // 10 minutes in ms
        const matchesChat = parsed.chatId === chatId;

        if (isRecent && matchesChat && !dismissed) {
          setPartialResponse(parsed);
        } else if (!isRecent || !matchesChat) {
          // Clear stale or irrelevant data
          localStorage.removeItem('partial-stream-response');
          setPartialResponse(null);
        }
      } catch (e) {
        console.error('Failed to parse partial response:', e);
        localStorage.removeItem('partial-stream-response');
        setPartialResponse(null);
      }
    }
  }, [chatId, dismissed]);

  const handleRecover = () => {
    if (partialResponse) {
      onRecover(partialResponse.content);
      localStorage.removeItem('partial-stream-response');
      setDismissed(true);
      setPartialResponse(null);
    }
  };

  const handleDismiss = () => {
    localStorage.removeItem('partial-stream-response');
    setDismissed(true);
    setPartialResponse(null);
  };

  if (!partialResponse) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="mb-4 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg shadow-sm"
    >
      <div className="flex items-start gap-3">
        <RotateCcw className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />

        <div className="flex-grow min-w-0">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
            Partial response available
          </p>
          <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
            A previous response was interrupted. Would you like to recover it?
          </p>
          {partialResponse.content && (
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 font-mono bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded truncate">
              {partialResponse.content.substring(0, 100)}
              {partialResponse.content.length > 100 && '...'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleRecover}
            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors shadow-sm"
            aria-label="Recover partial response"
          >
            Recover
          </button>
          <button
            onClick={handleDismiss}
            className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded transition-colors"
            aria-label="Dismiss recovery prompt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
