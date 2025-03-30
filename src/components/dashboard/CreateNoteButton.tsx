
import { Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface CreateNoteButtonProps {
  onClick: () => void;
}

const CreateNoteButton = ({ onClick }: CreateNoteButtonProps) => {
  return (
    <motion.div 
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-white dark:bg-gray-900 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all flex items-center justify-center h-full"
      style={{ minHeight: '180px' }}
    >
      <div className="flex flex-col items-center p-6 text-center">
        <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center mb-3">
          <Plus size={20} className="text-indigo-600 dark:text-indigo-400" />
        </div>
        <span className="text-gray-700 dark:text-gray-300 font-medium">Create new note</span>
        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Click to add a new note</p>
      </div>
    </motion.div>
  );
};

export default CreateNoteButton;
