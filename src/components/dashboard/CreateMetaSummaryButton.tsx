
import React from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';

interface CreateMetaSummaryButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

const CreateMetaSummaryButton: React.FC<CreateMetaSummaryButtonProps> = ({ onClick, disabled }) => {
  return (
    <Button 
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
      variant="default"
    >
      <PlusCircle className="h-4 w-4" />
      <span>Create Meta-Summary</span>
    </Button>
  );
};

export default CreateMetaSummaryButton;
