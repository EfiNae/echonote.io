// Function to summarize conversation history to reduce token count
export const summarizeConversation = (messages: any[]): any[] => {
  // If we have fewer than 10 messages, no need to summarize
  if (messages.length < 10) {
    return messages;
  }
  
  // Keep all system messages
  const systemMessages = messages.filter(msg => msg.role === 'system');
  
  // For user and assistant messages:
  // - Keep the 4 most recent messages
  // - For the rest, summarize by keeping just the first 100 chars
  const nonSystemMessages = messages
    .filter(msg => msg.role !== 'system')
    .map((msg, index, array) => {
      const isRecentMessage = index >= array.length - 4;
      
      if (isRecentMessage) {
        return msg; // Keep recent messages intact
      } else {
        // For older messages, truncate content
        const truncatedContent = msg.content.length > 100 
          ? msg.content.substring(0, 100) + '...' 
          : msg.content;
        
        return {
          role: msg.role,
          content: truncatedContent
        };
      }
    });
  
  return [...systemMessages, ...nonSystemMessages];
};
