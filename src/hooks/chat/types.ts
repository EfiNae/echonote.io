
// Define the structure of a chat message
export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
  isHidden?: boolean;
}

// Message handling options
export interface ChatMessagesOptions {
  initialMessage?: string;
  chatId?: string;
}
