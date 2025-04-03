
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle, FileText, Layers } from 'lucide-react';
import { CreateMetaSummaryDialog } from './CreateMetaSummaryDialog';
import { useTheme } from '@/contexts/ThemeContext';

interface DashboardActionsProps {
  onCreateNote: () => void;
}

const DashboardActions = ({ onCreateNote }: DashboardActionsProps) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [isMetaSummaryDialogOpen, setIsMetaSummaryDialogOpen] = useState(false);

  return (
    <div className="flex gap-2 sm:flex-row flex-col">
      <Button 
        onClick={onCreateNote} 
        className={`${isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white`}
      >
        <PlusCircle className="mr-2 h-4 w-4" /> 
        <span className="hidden sm:block">Create Note</span>
        <span className="sm:hidden">Note</span>
      </Button>
      
      <Button 
        variant="outline" 
        onClick={() => setIsMetaSummaryDialogOpen(true)}
        className={`${isDarkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}
      >
        <Layers className="mr-2 h-4 w-4" /> 
        <span className="hidden sm:block">Meta-Summary</span>
        <span className="sm:hidden">Meta</span>
      </Button>
      
      <CreateMetaSummaryDialog 
        isOpen={isMetaSummaryDialogOpen}
        onClose={() => setIsMetaSummaryDialogOpen(false)}
      />
    </div>
  );
};

export default DashboardActions;
