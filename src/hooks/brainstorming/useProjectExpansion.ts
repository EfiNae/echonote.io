
import { useState, useEffect } from 'react';
import { BrainstormingProject } from '@/services/projectService';

export function useProjectExpansion(projects: BrainstormingProject[]) {
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  
  // Set expanded projects when projects data loads
  useEffect(() => {
    if (projects.length > 0) {
      setExpandedProjects(new Set(projects.map(p => p.id)));
    }
  }, [projects]);
  
  const toggleProjectExpanded = (projectId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  return {
    expandedProjects,
    setExpandedProjects,
    toggleProjectExpanded
  };
}
