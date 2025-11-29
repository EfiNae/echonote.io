
import { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import AudioRecorder from './notes/AudioRecorder';
import FileUploader from './notes/FileUploader';
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from 'framer-motion';

interface CreateNoteDialogProps {
  isOpen?: boolean;
  onClose: () => void;
  onNoteCreated?: () => void;
}

const CreateNoteDialog = ({ isOpen, onClose, onNoteCreated }: CreateNoteDialogProps) => {
  const { toast } = useToast();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // If dialog is not open, don't render anything
  if (!isOpen) return null;

  const processRecording = async (audioUrl: string | null) => {
    if (!audioUrl) {
      toast({
        variant: "destructive",
        title: "Missing recording",
        description: "Please record or upload audio first",
      });
      return;
    }

    if (!profile) {
      toast({
        variant: "destructive",
        title: "Profile not loaded",
        description: "Please wait for your profile to load or try refreshing",
      });
      return;
    }

    // This function is now handled directly within the AudioRecorder component
    console.log('processRecording called with audioUrl:', audioUrl);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm"
        onClick={isProcessing ? undefined : onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="relative group"
        >
          {/* Gradient glow effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/40 via-primary/50 to-primary/40 rounded-2xl opacity-70 group-hover:opacity-100 blur-xl transition-all duration-500" />

          {/* Dialog content */}
          <div className="relative bg-gradient-to-br from-card via-surface/30 to-card rounded-2xl shadow-2xl w-full max-w-md border border-border/60">
            {/* Gradient accent bar at top */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent rounded-t-2xl" />

            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-1 rounded-full bg-gradient-to-b from-primary/80 to-primary" />
                  <h3 className="font-display text-2xl font-bold text-foreground bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text">
                    Create New Note
                  </h3>
                  <Sparkles className="h-5 w-5 text-primary/60" />
                </div>

                {/* Close button */}
                <button
                  onClick={onClose}
                  disabled={isProcessing}
                  className="relative group/close text-muted-foreground hover:text-foreground transition-colors duration-300 rounded-lg p-2 hover:bg-surface/80 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Close dialog"
                >
                  <X size={20} className="group-hover/close:rotate-90 transition-transform duration-300" />
                </button>
              </div>

              {/* Content */}
              <div className="space-y-4">
                <AudioRecorder
                  profile={profile}
                  isProcessing={isProcessing}
                  onProcessRecording={processRecording}
                  onClose={onClose}
                />

                <FileUploader
                  profile={profile}
                  isProcessing={isProcessing}
                  isRecording={isRecording}
                  onClose={onClose}
                />
              </div>

              {/* Processing indicator */}
              {isProcessing && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 p-4 rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 border border-primary/20"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="h-2 w-2 rounded-full bg-primary animate-ping" />
                      <div className="absolute inset-0 h-2 w-2 rounded-full bg-primary" />
                    </div>
                    <p className="text-sm font-medium text-primary">
                      Processing your audio... This may take a moment.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CreateNoteDialog;
