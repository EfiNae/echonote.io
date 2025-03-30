
import { Plus } from 'lucide-react';

interface CreateNoteButtonProps {
  onClick: () => void;
}

const CreateNoteButton = ({ onClick }: CreateNoteButtonProps) => {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-lg border border-dashed border-gray-300 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50 transition-all flex items-center justify-center"
      style={{ minHeight: '200px' }}
    >
      <div className="flex flex-col items-center p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-3">
          <Plus size={24} className="text-indigo-600" />
        </div>
        <span className="text-gray-600 font-medium">Create new note</span>
        <p className="text-xs text-gray-400 mt-1">Click to add a new note</p>
      </div>
    </div>
  );
};

export default CreateNoteButton;
