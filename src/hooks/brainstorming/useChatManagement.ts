
import { useState } from 'react';

export function useChatManagement() {
  const [chatToRename, setChatToRename] = useState<{id: string, title: string} | null>(null);
  const [chatToDelete, setChatToDelete] = useState<string | null>(null);

  return {
    chatToRename,
    setChatToRename,
    chatToDelete,
    setChatToDelete
  };
}
