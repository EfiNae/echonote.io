
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Layers } from "lucide-react";
import CreateMetaSummaryDialog from '../CreateMetaSummaryDialog';

const MetaSummaryButton = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  return (
    <>
      <Button 
        onClick={() => setIsDialogOpen(true)} 
        variant="outline" 
        className="gap-2"
      >
        <Layers className="h-4 w-4" />
        Meta-Summary
      </Button>
      
      <CreateMetaSummaryDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
      />
    </>
  );
};

export default MetaSummaryButton;
