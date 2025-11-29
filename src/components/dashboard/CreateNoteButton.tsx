
import { Plus } from 'lucide-react';

interface CreateNoteButtonProps {
  onClick: () => void;
}

const CreateNoteButton = ({ onClick }: CreateNoteButtonProps) => {
  return (
    <div
      onClick={onClick}
      className="bg-card rounded-card border-2 border-dashed border-border cursor-pointer hover:border-primary hover:bg-primary/5 transition-all duration-normal flex items-center justify-center group"
      style={{ minHeight: '200px' }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="flex flex-col items-center p-6 text-center">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors duration-normal group-hover:scale-110 transition-transform">
          <Plus size={28} className="text-primary" />
        </div>
        <span className="text-card-foreground font-medium text-base mb-1">Create new note</span>
        <p className="text-sm text-muted-foreground">Record or upload audio</p>
      </div>
    </div>
  );
};

export default CreateNoteButton;
