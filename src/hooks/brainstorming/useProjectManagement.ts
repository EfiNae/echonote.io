
import { useState } from 'react';

export function useProjectManagement() {
  const [projectToRename, setProjectToRename] = useState<{id: string, title: string} | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  return {
    projectToRename,
    setProjectToRename,
    projectToDelete,
    setProjectToDelete,
    newTitle,
    setNewTitle
  };
}
