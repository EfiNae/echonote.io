
import { getChatCompletion } from "../services/openaiService.ts";
import { fetchNotesForChat } from "../services/noteService.ts";
import { fetchChatMessages } from "../services/messageService.ts";
import { getMetaSummariesForChat } from "../services/metaSummaryService.ts";

interface ChatCompletionParams {
  messages: Array<{ role: string; content: string }>;
  chatId?: string;
  noteIds?: string[];
  metaSummaryIds?: string[];
  isFirstMessage?: boolean;
  contextAlreadySent?: boolean;
  metaSummaryDiscussion?: boolean;
  systemPrompt?: string;
}

export async function handleChatCompletion(params: ChatCompletionParams) {
  const { 
    messages, 
    chatId, 
    noteIds = [], 
    metaSummaryIds = [],
    isFirstMessage = false,
    contextAlreadySent = false,
    metaSummaryDiscussion = false,
    systemPrompt = ''
  } = params;

  try {
    // Clone messages array to avoid modifying the original
    const promptMessages = [...messages];
    
    // Handle meta-summary discussion first if flagged
    if (metaSummaryDiscussion && metaSummaryIds.length > 0) {
      console.log("Handling meta-summary discussion for chat", { 
        chatId, 
        metaSummaryIds,
        messageCount: messages.length
      });
      
      // Fetch the meta summaries
      const metaSummaries = await getMetaSummariesForChat(chatId || '');
      
      if (metaSummaries && metaSummaries.length > 0) {
        // Use custom system prompt for meta-summary discussions
        const metaSummaryPrompt = systemPrompt || `You are an AI Brainstorming Assistant.
The user just attached a meta-summary to this conversation. Your goal is to:
1. Quickly restate the meta-summary in your own words (briefly).
2. Proactively offer at least 3 creative directions or next steps for deeper brainstorming related to the meta-summary content.
3. Suggest relevant questions or prompts the user could explore further.

Maintain a concise but creative approach, and provide imaginative ways they can build on the meta-summary (e.g., generating an action plan, proposing follow-up research, or linking new ideas to the meta-summary's key themes).

Immediately provide these thoughts without waiting for the user to ask specifically. Be creative and helpful.`;
        
        // Replace any existing system message
        const systemMessageIndex = promptMessages.findIndex(msg => msg.role === 'system');
        if (systemMessageIndex !== -1) {
          promptMessages[systemMessageIndex] = { role: 'system', content: metaSummaryPrompt };
        } else {
          // Add system message at the beginning
          promptMessages.unshift({ role: 'system', content: metaSummaryPrompt });
        }
        
        // Add the meta summary content as context
        let metaSummaryText = "";
        metaSummaries.forEach((summary, index) => {
          metaSummaryText += `META-SUMMARY ${index + 1}: ${summary.title || 'Untitled'}\n\n${summary.content}\n\n`;
        });
        
        // Add the meta summary as a user message if it's not already in the messages
        if (!messages.some(msg => msg.content.includes(metaSummaryText))) {
          promptMessages.push({ role: 'user', content: metaSummaryText });
        }
        
        console.log("Sending meta-summary discussion to OpenAI with higher temperature");
        // Use higher temperature for more creative responses
        const response = await getChatCompletion(promptMessages, 0.7);
        return { response };
      }
    }
    
    // For the first message or if context hasn't been sent yet and we have a chat ID
    if ((isFirstMessage || !contextAlreadySent) && chatId) {
      // Check if we already have a system message
      const hasSystemMessage = promptMessages.some(msg => msg.role === 'system');
      
      // If not, add a default system message
      if (!hasSystemMessage) {
        const systemMessage = {
          role: 'system',
          content: 'You are a helpful AI assistant that specializes in brainstorming and creative thinking.'
        };
        promptMessages.unshift(systemMessage);
      }
      
      // Handle note context if we have noteIds or the chat has notes attached
      if (noteIds.length > 0 || chatId) {
        try {
          // Fetch notes associated with this chat
          const notes = await fetchNotesForChat(chatId, noteIds);
          
          if (notes && notes.length > 0) {
            // Construct a context message with all note content
            let notesContext = "I have access to the following notes from your account:\n\n";
            
            notes.forEach((note, i) => {
              notesContext += `NOTE ${i + 1}: ${note.title || 'Untitled Note'}\n`;
              notesContext += `${note.summary || note.content}\n\n`;
            });
            
            notesContext += "I'll use this information to provide more contextual assistance.";
            
            // Add this as a system message to provide context
            promptMessages.push({
              role: 'system',
              content: notesContext
            });
            
            console.log(`Added context from ${notes.length} notes to prompt`);
          }
        } catch (error) {
          console.error("Error fetching notes for context:", error);
        }
      }
      
      // Handle meta-summary context if we have metaSummaryIds
      if (metaSummaryIds.length > 0 || chatId) {
        try {
          // Fetch meta-summaries associated with this chat
          const metaSummaries = await getMetaSummariesForChat(chatId || '');
          
          if (metaSummaries && metaSummaries.length > 0) {
            // Construct a context message with all meta-summary content
            let metaSummaryContext = "I have access to the following synthesized content (meta-summaries) from your account:\n\n";
            
            metaSummaries.forEach((summary, i) => {
              metaSummaryContext += `META-SUMMARY ${i + 1}: ${summary.title || 'Untitled'}\n`;
              metaSummaryContext += `${summary.content}\n\n`;
            });
            
            metaSummaryContext += "I'll use this synthesized information to enhance our discussion.";
            
            // Add this as a system message to provide context
            promptMessages.push({
              role: 'system',
              content: metaSummaryContext
            });
            
            console.log(`Added context from ${metaSummaries.length} meta-summaries to prompt`);
          }
        } catch (error) {
          console.error("Error fetching meta-summaries for context:", error);
        }
      }
    }
    
    // Get the AI completion with appropriate temperature
    const response = await getChatCompletion(promptMessages);
    
    return { response };
  } catch (error) {
    console.error("Error in handleChatCompletion:", error);
    throw error;
  }
}
