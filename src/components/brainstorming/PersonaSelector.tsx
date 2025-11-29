import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown, MessageSquare, Code, BarChart3, Kanban, Users, Scale, Bug, Loader2 } from "lucide-react";
import { PersonaType, Persona, getPersonaList, getPersona, DBPersona, dbPersonaToPersona } from '@/types/personas';
import { supabase } from '@/integrations/supabase/client';

interface PersonaSelectorProps {
  selectedPersona: PersonaType;
  onPersonaChange: (persona: PersonaType) => void;
  disabled?: boolean;
}

// Map persona icon names to Lucide components
const iconMap: Record<string, React.ReactNode> = {
  MessageSquare: <MessageSquare className="h-4 w-4" />,
  Code: <Code className="h-4 w-4" />,
  BarChart3: <BarChart3 className="h-4 w-4" />,
  Kanban: <Kanban className="h-4 w-4" />,
  Users: <Users className="h-4 w-4" />,
  Scale: <Scale className="h-4 w-4" />,
  Bug: <Bug className="h-4 w-4" />,
};

// Fallback icon map using persona IDs (for backward compatibility)
const personaIcons: Record<PersonaType, React.ReactNode> = {
  general: <MessageSquare className="h-4 w-4" />,
  developer: <Code className="h-4 w-4" />,
  analyst: <BarChart3 className="h-4 w-4" />,
  product_manager: <Kanban className="h-4 w-4" />,
  tech_lead: <Users className="h-4 w-4" />,
  decision_maker: <Scale className="h-4 w-4" />,
  code_tester: <Bug className="h-4 w-4" />,
};

/**
 * Fetch personas from database
 */
async function fetchPersonas(): Promise<Persona[]> {
  const { data, error } = await supabase
    .from('personas')
    .select('*')
    .eq('is_active', true)
    .order('display_order');

  if (error) {
    console.error('Error fetching personas:', error);
    throw error;
  }

  return (data as DBPersona[]).map(dbPersonaToPersona);
}

const PersonaSelector: React.FC<PersonaSelectorProps> = ({
  selectedPersona,
  onPersonaChange,
  disabled = false
}) => {
  // Fetch personas from database with fallback to hardcoded data
  const { data: personas, isLoading } = useQuery({
    queryKey: ['personas'],
    queryFn: fetchPersonas,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    retry: 1,
    // Fallback to hardcoded personas if fetch fails
    placeholderData: getPersonaList(),
  });

  // Get current persona (fallback to hardcoded if not in list)
  const personaList = personas || getPersonaList();
  const currentPersona = personaList.find(p => p.id === selectedPersona) || getPersona(selectedPersona);

  // Helper to get icon for a persona
  const getPersonaIcon = (persona: Persona): React.ReactNode => {
    // Try to get icon from icon name first (DB personas)
    if (persona.icon && iconMap[persona.icon]) {
      return iconMap[persona.icon];
    }
    // Fall back to ID-based icons (hardcoded personas)
    return personaIcons[persona.id as PersonaType] || <MessageSquare className="h-4 w-4" />;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled || isLoading}>
        <div className="relative group/persona">
          {/* Refined gradient glow on hover */}
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/25 via-primary/30 to-primary/25 rounded-xl opacity-0 group-hover/persona:opacity-100 blur-sm transition-all duration-normal" />

          <Button
            variant="ghost"
            size="sm"
            className="relative flex items-center gap-2 h-9 px-3.5 bg-surface/90 backdrop-blur-sm hover:bg-surface border border-border/50 hover:border-primary/40 hover:shadow-sm text-muted-foreground hover:text-foreground transition-all duration-fast rounded-xl disabled:opacity-50 disabled:cursor-not-allowed group-hover/persona:-translate-y-0.5"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <div className="text-primary/70 group-hover/persona:text-primary transition-colors duration-fast">
                {getPersonaIcon(currentPersona)}
              </div>
            )}
            <span className="text-xs font-ui font-semibold tracking-wide">{currentPersona.name}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-50 group-hover/persona:opacity-100 transition-opacity duration-fast" />
          </Button>
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-80 bg-card/95 backdrop-blur-sm border-border/60 shadow-xl rounded-xl p-2"
      >
        <DropdownMenuLabel className="px-3 py-2 text-xs text-muted-foreground font-ui font-medium tracking-wide uppercase">
          Select AI Persona
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border/60 my-1.5" />

        <div className="space-y-1">
          {personaList.map((persona) => {
            const isSelected = selectedPersona === persona.id;

            return (
              <DropdownMenuItem
                key={persona.id}
                onClick={() => {
                  console.log(`[PersonaSelector] Selected persona: ${persona.id}`);
                  onPersonaChange(persona.id as PersonaType);
                }}
                className={`group/item flex items-start gap-3 py-3 px-3 cursor-pointer rounded-xl transition-all duration-fast focus:bg-transparent ${
                  isSelected
                    ? 'bg-gradient-to-br from-primary/15 via-primary/10 to-primary/5 border-l-2 border-primary shadow-sm'
                    : 'hover:bg-muted/40 hover:shadow-sm hover:-translate-y-0.5 focus:bg-muted/40'
                }`}
              >
                <div className={`mt-0.5 transition-colors duration-fast ${
                  isSelected ? 'text-primary' : 'text-muted-foreground group-hover/item:text-primary/80'
                }`}>
                  {getPersonaIcon(persona)}
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <span className={`text-sm font-ui font-semibold tracking-tight transition-colors duration-fast ${
                    isSelected ? 'text-primary' : 'text-foreground group-hover/item:text-foreground'
                  }`}>
                    {persona.name}
                  </span>
                  <span className="text-xs font-body text-muted-foreground leading-relaxed">
                    {persona.description}
                  </span>
                </div>
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default PersonaSelector;
