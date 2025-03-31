
import { Plus } from 'lucide-react';

interface CreateNoteButtonProps {
  onClick: () => void;
}

const CreateNoteButton = ({ onClick }: CreateNoteButtonProps) => {
  return (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all flex items-center justify-center"
      style={{ minHeight: '200px' }}
    >
      <div className="flex flex-col items-center p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-900/50 flex items-center justify-center mb-3">
          <Plus size={24} className="text-indigo-600 dark:text-indigo-400" />
        </div>
        <span className="text-gray-600 dark:text-gray-300 font-medium">Create new note</span>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Click to add a new note</p>
      </div>
    </div>
  );
};

export default CreateNoteButton;
