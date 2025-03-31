
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SaveChangesDialogProps {
  isOpen: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

const SaveChangesDialog = ({ isOpen, onSave, onDiscard, onCancel }: SaveChangesDialogProps) => {
  // Handle save action
  const handleSave = () => {
    onSave();
  };
  
  // Handle discard action
  const handleDiscard = () => {
    onDiscard();
  };
  
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        onCancel();
      }
    }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Save changes?</AlertDialogTitle>
          <AlertDialogDescription>
            You have unsaved changes. Would you like to save them before closing?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <AlertDialogAction 
            onClick={handleDiscard} 
            className="bg-red-500 hover:bg-red-600"
          >
            Discard
          </AlertDialogAction>
          <AlertDialogAction 
            onClick={handleSave}
          >
            Save
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default SaveChangesDialog;
