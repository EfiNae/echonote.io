
import { useState } from 'react';
import { fetchChatNotes } from '@/services/brainstormingService';
import { fetchChatMetaSummaries } from '@/services/metaSummaryService';
import { ChatMessage } from './types';
import { toast } from '@/hooks/use-toast';
import { detectSearchIntent } from '@/utils/searchIntentDetection';
import { useSearchNotifications } from './useSearchNotifications';
import { aiChatService } from '@/services/aiChatService';

/**
 * Hook to handle AI responses for chat interactions
 */
export const useAIResponse = (chatId?: string) => {
  // Use the search notifications hook
  const { 
    isSearching, 
    notifySearchStarted,
    notifySearchCompleted,
    notifySearchError
  } = useSearchNotifications();
  
  // Get AI response for a user message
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
        notifySearchStarted();
      }
      
      // Collect all previous messages to provide context
      const contextMessages = [...messages];
      
      // Add the new user message
      contextMessages.push({ role: 'user', content: userMessage });
      
      // Get note IDs and meta-summary IDs for the current chat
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
      const sessionKey = `chat-${chatId}-context-sent`;
      let contextAlreadySent = sessionStorage.getItem(sessionKey) === 'true';
      
      // For meta-summaries, we want to always send them (they may have been added after the chat started)
      if (metaSummaryIds.length > 0) {
        console.log("Meta-summaries found, forcing context to be sent");
        contextAlreadySent = false;
      }
      
      try {
        // Call the AI service
        const { response, webSearchUsed } = await aiChatService.getChatCompletion(
          contextMessages,
          {
            chatId,
            noteIds,
            metaSummaryIds,
            isFirstMessage,
            contextAlreadySent,
            enableWebSearch: isLikelySearchRequest
          }
        );
        
        // Check if the response contains citations [1], [2], etc.
        const citationPattern = /\[\d+\]/;
        const containsCitations = citationPattern.test(response);
        
        // Handle search notifications
        if (isLikelySearchRequest) {
          notifySearchCompleted(Boolean(webSearchUsed), containsCitations);
        }
        
        // If this was the first successful message with notes or meta-summaries, mark context as sent
        if (!contextAlreadySent && (noteIds.length > 0 || metaSummaryIds.length > 0)) {
          sessionStorage.setItem(sessionKey, 'true');
          console.log(`Marked full context as sent for chat ${chatId}`);
        }
        
        return response;
      } catch (error) {
        // Show appropriate error messages based on the error type
        console.error('Error getting AI response:', error);
        
        if (isLikelySearchRequest) {
          notifySearchError();
        } else {
          toast({
            title: 'Error',
            description: 'Failed to get AI response. Please try again.',
            variant: 'destructive',
          });
        }
        
        // Generic fallback response
        let errorMessage = "I'm sorry, I couldn't process your request right now.";
        
        if (error instanceof Error && error.message.includes('Failed to fetch')) {
          errorMessage = "I'm having trouble connecting to the AI service. Please check your internet connection and try again.";
        }
        
        return errorMessage;
      }
    } catch (error) {
      // Handle any unexpected errors at the top level
      console.error('Unexpected error in getAIResponse:', error);
      
      toast({
        title: 'Error',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
      
      return "I'm sorry, I couldn't process your request right now. Let's continue our discussion.";
    }
  };
  
  return { 
    getAIResponse,
    isSearching
  };
};
