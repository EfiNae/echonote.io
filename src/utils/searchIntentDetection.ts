
import { isHebrew } from './textFormatting';

/**
 * Detects if a message likely contains a search intent
 * @param message The user message to analyze
 * @returns Boolean indicating if the message is likely a search request
 */
export function detectSearchIntent(message: string): boolean {
  // Check if the message is in Hebrew first
  const isHebrewMessage = isHebrew(message);
  
  if (isHebrewMessage) {
    // Hebrew search phrases
    const hebrewSearchPhrases = [
      'חפש', 'תחפש', 'חיפוש', 'תמצא', 'למצוא', 'לחפש',
      'חפש באינטרנט', 'חפש ברשת', 'מצא מידע', 'מצא לי',
      'חפש לי', 'תבדוק', 'בדוק', 'מידע על', 'מה זה',
      'תמצא לי', 'אני רוצה לדעת על', 'אני מחפש', 'חפשי',
      'תמצאי', 'ספר לי על', 'מה ידוע על'
    ];
    
    // Hebrew question patterns as strings (since regex is complex for Hebrew)
    const hebrewQuestionPhrases = [
      'מה', 'איך', 'למה', 'מדוע', 'מתי', 'איפה', 'היכן',
      'האם', 'כמה', 'איזה', 'מי', 'איזו', 'באיזה'
    ];
    
    // Check for Hebrew search phrases
    for (const phrase of hebrewSearchPhrases) {
      if (message.includes(phrase)) {
        console.log(`Hebrew search intent detected with phrase: "${phrase}" in message: "${message.substring(0, 50)}..."`);
        return true;
      }
    }
    
    // Check for Hebrew question phrases
    for (const phrase of hebrewQuestionPhrases) {
      // Add word boundary check by ensuring the phrase is followed by a space or punctuation
      const wordBoundaryPattern = new RegExp(`\\b${phrase}\\b`);
      if (wordBoundaryPattern.test(message)) {
        console.log(`Hebrew search intent detected with question phrase: "${phrase}" in message: "${message.substring(0, 50)}..."`);
        return true;
      }
    }
    
    // If Hebrew text contains a question mark, it's likely a search
    if (message.includes('?')) {
      console.log(`Hebrew search intent detected with question mark in message: "${message.substring(0, 50)}..."`);
      return true;
    }
    
    // For short Hebrew messages (likely direct questions)
    if (message.length < 50 && hebrewQuestionPhrases.some(phrase => message.startsWith(phrase))) {
      console.log(`Hebrew search intent detected in short question: "${message}"`);
      return true;
    }
  }
  
  // English search phrases
  const searchPhrases = [
    'search for', 'search the web', 'search the internet', 'look up', 'find information',
    'search online', 'google', 'search google', 'find on the web', 'look online',
    'web search', 'internet search', 'find out', 'research', 'check online',
    'what is the latest', 'recent news', 'current information', 'updated info',
    'tell me about', 'what happened', 'can you find', 'search about', 'look for',
    'find me', 'get me information', 'search more about', 'find articles about',
    'find research on', 'get data on', 'retrieve information about', 'browse for',
    'can you search', 'please search', 'find news about', 'find resources about',
    'find studies on', 'find papers on', 'search the latest about'
  ];
  
  const messageLower = message.toLowerCase();
  
  // First check for direct search requests
  for (const phrase of searchPhrases) {
    if (messageLower.includes(phrase.toLowerCase())) {
      console.log(`Search intent detected with phrase: "${phrase}" in message: "${message.substring(0, 50)}..."`);
      return true;
    }
  }
  
  // Check for question patterns that likely need web search
  const questionPatterns = [
    /what (is|are|was|were) the latest/i,
    /when (did|was|will)/i,
    /where (is|are|can i)/i,
    /who (is|are|was|were)/i,
    /how (to|can|do|does)/i,
    /can you (tell|find) (me|out) (about|what|when|where|why|how)/i
  ];
  
  for (const pattern of questionPatterns) {
    if (pattern.test(messageLower)) {
      console.log(`Search intent detected with question pattern: ${pattern} in message: "${message.substring(0, 50)}..."`);
      return true;
    }
  }
  
  return false;
}
