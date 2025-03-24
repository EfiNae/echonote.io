
import { useRef } from 'react';

/**
 * Simplified hook that just returns a ref for contentEditable elements
 * We're relying on native browser behavior with dir="auto" instead of complex logic
 */
export function useTextDirection<T extends HTMLElement>() {
  return useRef<T>(null);
}
