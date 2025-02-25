
import { X, MessageCircle, Upload } from 'lucide-react';

interface CreateNoteDialogProps {
  onClose: () => void;
}

const CreateNoteDialog = ({ onClose }: CreateNoteDialogProps) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-800">Create New Note</h3>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <X size={20} />
            </button>
          </div>
          
          <div className="space-y-4">
            <button className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
                <MessageCircle size={20} className="text-indigo-600" />
              </div>
              <div className="text-left">
                <h4 className="font-medium text-gray-900">Record Audio</h4>
                <p className="text-sm text-gray-500">Start recording your meeting or lecture</p>
              </div>
            </button>
            
            <button className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
                <Upload size={20} className="text-indigo-600" />
              </div>
              <div className="text-left">
                <h4 className="font-medium text-gray-900">Upload File</h4>
                <p className="text-sm text-gray-500">Upload MP3, video, PDF, or Word document</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateNoteDialog;
