import { useState, useCallback } from 'react';

export interface ReasoningStep {
  id: string;
  title: string;
  description?: string;
  resultCount?: number;
  isExpanded: boolean;
  children?: ReasoningStep[];
}

export interface ReasoningState {
  steps: ReasoningStep[];
  isExpanded: boolean;
  isStreaming: boolean;
  elapsedTime: number;
}

export function useReasoningState() {
  const [state, setState] = useState<ReasoningState>({
    steps: [],
    isExpanded: true, // Auto-expand while streaming
    isStreaming: false,
    elapsedTime: 0,
  });

  // Toggle main panel expansion
  const toggleExpanded = useCallback(() => {
    setState(prev => ({ ...prev, isExpanded: !prev.isExpanded }));
  }, []);

  // Toggle individual step expansion
  const toggleStepExpanded = useCallback((stepId: string) => {
    setState(prev => ({
      ...prev,
      steps: prev.steps.map(step =>
        step.id === stepId
          ? { ...step, isExpanded: !step.isExpanded }
          : step
      ),
    }));
  }, []);

  // Add a new step
  const addStep = useCallback((step: Omit<ReasoningStep, 'isExpanded'>) => {
    setState(prev => ({
      ...prev,
      steps: [...prev.steps, { ...step, isExpanded: false }],
    }));
  }, []);

  // Update an existing step
  const updateStep = useCallback((stepId: string, updates: Partial<ReasoningStep>) => {
    setState(prev => ({
      ...prev,
      steps: prev.steps.map(step =>
        step.id === stepId
          ? { ...step, ...updates }
          : step
      ),
    }));
  }, []);

  // Set all steps at once
  const setSteps = useCallback((steps: Array<Omit<ReasoningStep, 'isExpanded'>>) => {
    setState(prev => ({
      ...prev,
      steps: steps.map(step => ({ ...step, isExpanded: false })),
    }));
  }, []);

  // Start streaming mode
  const startStreaming = useCallback(() => {
    setState(prev => ({
      ...prev,
      isStreaming: true,
      isExpanded: true, // Auto-expand when streaming starts
      steps: [],
      elapsedTime: 0,
    }));
  }, []);

  // Stop streaming mode
  const stopStreaming = useCallback(() => {
    setState(prev => ({
      ...prev,
      isStreaming: false,
      // Optionally collapse after streaming completes
      // isExpanded: false,
    }));
  }, []);

  // Update elapsed time
  const setElapsedTime = useCallback((time: number) => {
    setState(prev => ({ ...prev, elapsedTime: time }));
  }, []);

  // Reset state
  const reset = useCallback(() => {
    setState({
      steps: [],
      isExpanded: true,
      isStreaming: false,
      elapsedTime: 0,
    });
  }, []);

  // Collapse all steps
  const collapseAll = useCallback(() => {
    setState(prev => ({
      ...prev,
      isExpanded: false,
      steps: prev.steps.map(step => ({ ...step, isExpanded: false })),
    }));
  }, []);

  // Expand all steps
  const expandAll = useCallback(() => {
    setState(prev => ({
      ...prev,
      isExpanded: true,
      steps: prev.steps.map(step => ({ ...step, isExpanded: true })),
    }));
  }, []);

  return {
    ...state,
    stepCount: state.steps.length,
    toggleExpanded,
    toggleStepExpanded,
    addStep,
    updateStep,
    setSteps,
    startStreaming,
    stopStreaming,
    setElapsedTime,
    reset,
    collapseAll,
    expandAll,
  };
}
