import React, { useState, useEffect } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown, Sparkles, Loader2, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { getAIModelPreference, updateAIModelPreference } from '@/services/profileService';

interface AIModelSwitcherProps {
  disabled?: boolean;
}

export const AIModelSwitcher: React.FC<AIModelSwitcherProps> = ({ disabled = false }) => {
  const [aiModel, setAiModel] = useState<'gpt' | 'claude'>('claude');
  const [isLoading, setIsLoading] = useState(true);
  const [isSwitching, setIsSwitching] = useState(false);
  const { toast } = useToast();

  // Load user's AI model preference
  useEffect(() => {
    const loadPreference = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const preference = await getAIModelPreference(session.user.id);
        setAiModel(preference);
      } catch (error) {
        console.error('Error loading AI model preference:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadPreference();
  }, []);

  const handleModelChange = async (newModel: 'gpt' | 'claude') => {
    if (disabled || isSwitching || newModel === aiModel) return;

    setIsSwitching(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Error",
          description: "You must be logged in to change AI model",
          variant: "destructive",
        });
        return;
      }

      await updateAIModelPreference(session.user.id, newModel);
      setAiModel(newModel);

      toast({
        title: "AI Model Updated",
        description: `Switched to ${newModel.toUpperCase()}`,
      });
    } catch (error) {
      console.error('Error updating AI model preference:', error);
      toast({
        title: "Error",
        description: "Failed to update AI model preference",
        variant: "destructive",
      });
    } finally {
      setIsSwitching(false);
    }
  };

  if (isLoading) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled
        className="gap-2"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm">Loading...</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || isSwitching}
          className="gap-2"
        >
          {isSwitching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span className="text-sm font-medium">
            {aiModel === 'claude' ? 'Claude' : 'GPT'}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Select AI Model</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => handleModelChange('claude')}
          className="gap-2 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="flex flex-col">
              <span className="font-medium">Claude</span>
              <span className="text-xs text-muted-foreground">Recommended</span>
            </div>
            {aiModel === 'claude' && <Check className="h-4 w-4" />}
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleModelChange('gpt')}
          className="gap-2 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-medium">GPT</span>
            {aiModel === 'gpt' && <Check className="h-4 w-4" />}
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
