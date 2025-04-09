
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { fetchChatNotes } from '@/services/brainstormingService';
import { fetchChatMetaSummaries } from '@/services/metaSummaryService';
import { ChatMessage } from './types';
import { useState } from 'react';

export const useAIResponse = (chatId?: string) => {
  const [isSearching, setIsSearching] = useState(false);
  
  // Get AI response from our edge function
  const getAIResponse = async (
    userMessage: string, 
    messages: ChatMessage[],
    isFirstMessage: boolean
  ): Promise<string> => {
    try {
      console.log(`Getting AI response for message with ${userMessage.length} characters`);
      console.log(`Chat ID: ${chatId || 'none'}, isFirstMessage: ${isFirstMessage}`);
      
      // Enhanced search intent detection
      const isLikelySearchRequest = detectSearchIntent(userMessage);
      if (isLikelySearchRequest) {
        console.log('Message appears to be a search request, enabling web search');
        setIsSearching(true);
        
        // Show user that search is being performed
        toast({
          title: 'Searching the web',
          description: 'Looking for relevant information online...',
          duration: 3000,
        });
      }
      
      // Collect all previous messages to provide context (excluding hidden system messages)
      const contextMessages = messages
        .filter(msg => !msg.isHidden)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));
      
      // Add the new user message
      contextMessages.push({ role: 'user', content: userMessage });
      
      console.log(`Calling AI with ${contextMessages.length} context messages`);
      
      // Get note IDs for the current chat if we have a chatId
      let noteIds: string[] = [];
      let metaSummaryIds: string[] = [];
      
      if (chatId) {
        try {
          // Get attached notes
          console.log(`Fetching notes for chat ${chatId}`);
          const notes = await fetchChatNotes(chatId);
          noteIds = notes.map(note => note.id);
          console.log(`Found ${noteIds.length} attached notes for chat ${chatId}`);
          
          // Get attached meta-summaries
          console.log(`Fetching meta-summaries for chat ${chatId}`);
          const metaSummaries = await fetchChatMetaSummaries(chatId);
          metaSummaryIds = metaSummaries.map(ms => ms.id);
          console.log(`Found ${metaSummaryIds.length} attached meta-summaries for chat ${chatId}`);
          console.log("Meta summary IDs:", metaSummaryIds);
          
          if (metaSummaries.length > 0) {
            console.log("Meta summaries found:", metaSummaries.map(ms => ({
              id: ms.id,
              title: ms.title,
              contentPreview: ms.content.substring(0, 50) + '...'
            })));
          }
        } catch (error) {
          console.error('Error fetching attachments for chat:', error);
        }
      }
      
      // Check if this chat has already received the full context
      // We'll use sessionStorage to track this on a per-chat basis
      const sessionKey = `chat-${chatId}-context-sent`;
      let contextAlreadySent = sessionStorage.getItem(sessionKey) === 'true';
      
      // For meta-summaries, we want to always send them (they may have been added after the chat started)
      // So if we have meta-summaries, we'll ignore the contextAlreadySent flag
      if (metaSummaryIds.length > 0) {
        console.log("Meta-summaries found, forcing context to be sent");
        contextAlreadySent = false;
      }
      
      console.log(
        `Context info - chatId: ${chatId}, ` +
        `isFirstMessage: ${isFirstMessage}, ` + 
        `contextAlreadySent: ${contextAlreadySent}, ` +
        `metaSummaryIds: ${metaSummaryIds.length}`
      );
      
      // Call our edge function with chatId, noteIds, and metaSummaryIds
      console.log('Invoking chat-completion edge function');
      const startTime = Date.now();
      
      try {
        // Fixed TS2445 error by removing direct url access
        const { data, error } = await supabase.functions.invoke('chat-completion', {
          body: { 
            messages: contextMessages,
            chatId: chatId,
            noteIds: noteIds,
            metaSummaryIds: metaSummaryIds,
            isFirstMessage: isFirstMessage,
            contextAlreadySent: contextAlreadySent,
            enableWebSearch: isLikelySearchRequest // Pass the search flag
          }
        });
        
        const endTime = Date.now();
        console.log(`Edge function call completed in ${endTime - startTime}ms`);
        console.log('Edge function response:', data); // Log the full response for debugging
        
        // Always reset the searching state when we get a response
        setIsSearching(false);
        
        if (data && data.webSearchUsed) {
          console.log('Web search was used in the response');
          
          // Check if the response contains citations [1], [2], etc.
          const citationPattern = /\[\d+\]/;
          const containsCitations = citationPattern.test(data.response);
          
          // Notify the user that search results were found and used
          toast({
            title: 'Web search completed',
            description: containsCitations 
              ? 'Found relevant information online. Citations included in the response.' 
              : 'Search completed, but limited relevant information was found.',
            duration: 3000,
          });
        } else if (isLikelySearchRequest) {
          // If we thought it was a search request but no search was performed
          console.log('Search was requested but not used in the response');
          toast({
            title: 'Search attempted',
            description: 'Could not find specific information online. Answering from existing knowledge.',
            duration: 3000,
          });
        }
        
        // If this was the first successful message with notes or meta-summaries, mark context as sent
        if (!contextAlreadySent && !error && (noteIds.length > 0 || metaSummaryIds.length > 0)) {
          sessionStorage.setItem(sessionKey, 'true');
          console.log(`Marked full context as sent for chat ${chatId}`);
        }
        
        if (error) {
          console.error('Error calling chat-completion:', error);
          // More detailed error logging
          console.error('Error details:', JSON.stringify(error));
          
          toast({
            title: 'Error',
            description: 'Failed to get AI response. Please try again.',
            variant: 'destructive',
          });
          return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
        }
        
        if (!data || !data.response) {
          console.error('Invalid response format from AI assistant:', data);
          toast({
            title: 'Error',
            description: 'Received invalid response format. Please try again.',
            variant: 'destructive',
          });
          return "I'm sorry, I received an invalid response format. Let's continue our discussion.";
        }
        
        console.log(`Received AI response with ${data.response.length} characters`);
        return data.response;
      } catch (invokeError) {
        // Reset searching state on error
        setIsSearching(false);
        
        console.error('Error invoking chat-completion function:', invokeError);
        console.error('Error details:', JSON.stringify(invokeError, null, 2));
        
        // More specific error message based on the error type
        let errorMessage = "I'm sorry, I couldn't process your request right now.";
        
        if (invokeError.message && invokeError.message.includes('Failed to fetch')) {
          errorMessage = "I'm having trouble connecting to the AI service. Please check your internet connection and try again.";
        }
        
        toast({
          title: 'Error',
          description: 'Failed to connect to AI service. Please try again.',
          variant: 'destructive',
        });
        
        return errorMessage;
      }
    } catch (error) {
      // Reset searching state on error
      setIsSearching(false);
      
      console.error('Error getting AI response:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      toast({
        title: 'Error',
        description: 'Failed to get AI response. Please try again.',
        variant: 'destructive',
      });
      return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
    }
  };
  
  return { 
    getAIResponse,
    isSearching // Expose this state so the UI can show a search indicator
  };
};

// Enhanced search intent detection with more patterns
function detectSearchIntent(message: string): boolean {
  // Check if the message is in Hebrew first
  const hebrewDetector = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
  const isHebrewMessage = hebrewDetector.test(message);
  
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
