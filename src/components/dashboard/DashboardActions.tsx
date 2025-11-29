
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Layers3 } from 'lucide-react';
import { CreateMetaSummaryDialog } from './CreateMetaSummaryDialog';

interface DashboardActionsProps {
  onCreateNote: () => void;
}

const DashboardActions = ({ onCreateNote }: DashboardActionsProps) => {
  const [isMetaSummaryDialogOpen, setIsMetaSummaryDialogOpen] = useState(false);

  return (
    <div className="flex gap-2.5 sm:flex-row flex-col">
      {/* Create Note Button with gradient and glow effect */}
      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/60 via-primary to-primary/60 rounded-xl opacity-70 group-hover:opacity-100 blur transition-all duration-300" />
        <Button
          onClick={onCreateNote}
          className="relative h-11 px-5 bg-gradient-to-br from-primary via-primary to-primary/90 hover:from-primary-hover hover:via-primary-hover hover:to-primary-hover text-primary-foreground font-semibold shadow-lg hover:shadow-xl transition-all duration-fast rounded-xl border-0"
        >
          <Plus className="mr-2 h-5 w-5" strokeWidth={2.5} />
          <span className="hidden sm:inline">Create Note</span>
          <span className="sm:hidden">Note</span>
        </Button>
      </div>

      {/* Meta-Summary Button with subtle gradient border */}
      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/30 via-primary/20 to-primary/30 rounded-xl opacity-0 group-hover:opacity-100 blur transition-all duration-300" />
        <Button
          variant="outline"
          onClick={() => setIsMetaSummaryDialogOpen(true)}
          className="relative h-11 px-5 bg-surface/80 backdrop-blur-sm border-border/60 hover:border-primary/40 hover:bg-surface text-foreground font-medium shadow-sm hover:shadow-md transition-all duration-fast rounded-xl"
        >
          <Layers3 className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">Meta-Summary</span>
          <span className="sm:hidden">Meta</span>
        </Button>
      </div>

      <CreateMetaSummaryDialog
        isOpen={isMetaSummaryDialogOpen}
        onClose={() => setIsMetaSummaryDialogOpen(false)}
      />
    </div>
  );
};

export default DashboardActions;
