
import React from 'react';
import { Search, Sparkles } from 'lucide-react';
import { Input } from '../ui/input';
import { UserProfile } from '@/types/notes';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { ThemePresetDropdown } from '@/components/theme/ThemePresetDropdown';
import DashboardActions from './DashboardActions';

interface DashboardHeaderProps {
  profile?: UserProfile;
  onCreateNote: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  profile,
  onCreateNote,
  searchQuery,
  onSearchChange
}) => {
  return (
    <div className="sticky top-0 z-10 bg-gradient-to-br from-background via-surface/30 to-background backdrop-blur-xl border-b border-border/40 shadow-sm">
      {/* Gradient accent bar */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

      <div className="p-4 sm:p-5 flex flex-col gap-4">
        {/* Top row: Title and theme controls */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex h-10 w-1 rounded-full bg-gradient-to-b from-primary/80 to-primary" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text">
              {profile?.first_name ? `${profile.first_name}'s Notes` : 'My Notes'}
            </h1>
            <Sparkles className="h-5 w-5 text-primary/60 hidden sm:block" />
          </div>
          <div className="flex gap-2 items-center">
            <ThemeToggle />
            <ThemePresetDropdown />
          </div>
        </div>

        {/* Bottom row: Search and actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
          {/* Enhanced search bar with gradient border effect */}
          <div className="relative group w-full sm:w-64 md:w-80 lg:w-96">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 rounded-xl opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 blur transition-all duration-300" />
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors duration-fast z-10" />
              <Input
                type="search"
                placeholder="Search notes..."
                className="pl-10 pr-4 h-11 w-full bg-surface/80 backdrop-blur-sm border-border/60 text-foreground placeholder:text-muted-foreground rounded-xl transition-all duration-fast focus:border-primary/40 focus:ring-2 focus:ring-primary/10 focus:bg-surface shadow-sm"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          </div>

          <DashboardActions onCreateNote={onCreateNote} />
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
