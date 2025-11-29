import { useEffect, useState, useCallback } from 'react';

/**
 * Hook to detect when the browser tab becomes hidden/visible
 *
 * Uses the Page Visibility API to track when users switch tabs or minimize the browser.
 * This is crucial for handling edge cases during streaming:
 * - Browsers throttle timers in background tabs (setInterval can slow to 1 update/sec)
 * - Network requests may be paused or delayed
 * - SSE connections might be dropped
 * - UI updates might not render until tab is re-focused
 *
 * @returns {object} Object with visibility state and callbacks
 */
export function usePageVisibility() {
  const [isVisible, setIsVisible] = useState<boolean>(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [hiddenAt, setHiddenAt] = useState<number | null>(null);
  const [visibleAt, setVisibleAt] = useState<number | null>(null);

  // Calculate how long the tab was hidden (in milliseconds)
  const getHiddenDuration = useCallback((): number | null => {
    if (hiddenAt && visibleAt && visibleAt > hiddenAt) {
      return visibleAt - hiddenAt;
    }
    return null;
  }, [hiddenAt, visibleAt]);

  useEffect(() => {
    // Check if Page Visibility API is supported
    if (typeof document === 'undefined' || !document.addEventListener) {
      return;
    }

    const handleVisibilityChange = () => {
      const isNowVisible = !document.hidden;
      setIsVisible(isNowVisible);

      if (isNowVisible) {
        // Tab became visible
        const now = Date.now();
        setVisibleAt(now);

        // Log visibility change for debugging
        if (hiddenAt) {
          const duration = now - hiddenAt;
          console.log(
            `[usePageVisibility] Tab became visible after ${(duration / 1000).toFixed(1)}s in background`
          );
        }
      } else {
        // Tab became hidden
        const now = Date.now();
        setHiddenAt(now);
        console.log('[usePageVisibility] Tab became hidden');
      }
    };

    // Listen for visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hiddenAt]);

  return {
    /** Whether the tab is currently visible */
    isVisible,
    /** Timestamp when tab was last hidden (null if never hidden or currently visible) */
    hiddenAt,
    /** Timestamp when tab was last made visible (null if never made visible) */
    visibleAt,
    /** Get duration tab was hidden in milliseconds (null if not applicable) */
    getHiddenDuration,
  };
}
