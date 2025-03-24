
import { useEffect, useRef } from 'react';
import { startsWithRTL, applyProperBidi } from '@/utils/directionUtils';

/**
 * Custom hook to handle text direction in contenteditable elements
 * 
 * @param initialContent - The initial content text
 * @param isContentRTL - Boolean flag if content should be RTL by default
 * @returns A ref to attach to the contentEditable element
 */
export function useTextDirection<T extends HTMLElement>(
  initialContent: string | undefined, 
  isContentRTL: boolean
) {
  const elementRef = useRef<T>(null);
  
  // Apply direction handling on mount and content updates
  useEffect(() => {
    if (!elementRef.current) return;
    
    // Set dir attribute based on content analysis or flag
    const shouldBeRTL = isContentRTL || (initialContent ? startsWithRTL(initialContent) : false);
    
    // Ensure the element has proper direction attributes
    elementRef.current.dir = 'auto';
    
    // Apply bidi isolation to ensure proper rendering
    applyProperBidi(elementRef.current);
    
    // Add input event listener to dynamically update bidi if needed
    const handleTextChange = () => {
      if (elementRef.current) {
        applyProperBidi(elementRef.current);
      }
    };
    
    elementRef.current.addEventListener('input', handleTextChange);
    
    return () => {
      if (elementRef.current) {
        elementRef.current.removeEventListener('input', handleTextChange);
      }
    };
  }, [initialContent, isContentRTL]);
  
  return elementRef;
}
