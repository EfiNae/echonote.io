import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  compressAudioFile,
  cancelCompression,
  formatFileSize,
  estimateCompressionTime,
  CompressionProgress,
  CompressionResult,
} from '@/services/compressionService';
import { FileAudio, Loader2, CheckCircle2, XCircle, ArrowRight, AlertTriangle } from 'lucide-react';

interface CompressionModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: File | null;
  onCompressionComplete: (compressedFile: File) => void;
  maxSizeMB?: number;
}

type CompressionState = 'idle' | 'compressing' | 'success' | 'error';

const CompressionModal: React.FC<CompressionModalProps> = ({
  isOpen,
  onClose,
  file,
  onCompressionComplete,
  maxSizeMB = 60,
}) => {
  const [state, setState] = useState<CompressionState>('idle');
  const [progress, setProgress] = useState<CompressionProgress | null>(null);
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCompress = useCallback(async () => {
    if (!file) return;

    setState('compressing');
    setError(null);
    // Initialize progress immediately so UI shows
    setProgress({
      stage: 'reading',
      progress: 0,
      message: 'Starting compression...',
    });

    const compressionResult = await compressAudioFile(
      file,
      'speech', // Optimal for transcription
      (progressUpdate) => {
        setProgress(progressUpdate);
      }
    );

    if (compressionResult.success && compressionResult.compressedFile) {
      setResult(compressionResult);
      setState('success');
    } else {
      setError(compressionResult.error || 'Compression failed');
      setState('error');
    }
  }, [file]);

  const handleCancel = useCallback(() => {
    cancelCompression();
    setError('Compression cancelled');
    setState('error');
  }, []);

  const handleUseCompressed = useCallback(() => {
    if (result?.compressedFile) {
      onCompressionComplete(result.compressedFile);
      handleClose();
    }
  }, [result, onCompressionComplete]);

  const handleClose = useCallback(() => {
    setState('idle');
    setProgress(null);
    setResult(null);
    setError(null);
    onClose();
  }, [onClose]);

  if (!file) return null;

  const fileSizeMB = file.size / (1024 * 1024);
  const estimatedTime = estimateCompressionTime(fileSizeMB);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && state !== 'compressing' && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileAudio className="h-5 w-5 text-primary" />
            Compress File
          </DialogTitle>
          <DialogDescription>
            Your file exceeds the {maxSizeMB}MB limit. Compress it in your browser before uploading.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* File Info */}
          <div className="rounded-lg border bg-muted/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm truncate max-w-[200px]" title={file.name}>
                  {file.name}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Current size: <span className="font-semibold text-red-500">{formatFileSize(file.size)}</span>
                </p>
              </div>
              {state === 'success' && result && (
                <div className="text-right">
                  <ArrowRight className="h-4 w-4 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">
                    New size: <span className="font-semibold text-green-500">{formatFileSize(result.compressedSize!)}</span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Idle State */}
          {state === 'idle' && (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                <p>The file will be compressed to MP3 format optimized for speech transcription:</p>
                <ul className="mt-2 ml-4 list-disc space-y-1 text-xs">
                  <li>Mono audio (single channel)</li>
                  <li>16kHz sample rate</li>
                  <li>64kbps bitrate</li>
                </ul>
              </div>
              <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-2 rounded">
                <span>Estimated time: {estimatedTime}</span>
              </div>
            </div>
          )}

          {/* Compressing State */}
          {state === 'compressing' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span className="text-sm font-medium">{progress?.message || 'Starting...'}</span>
              </div>
              <Progress value={progress?.progress || 0} className="h-2" />
              <p className="text-xs text-muted-foreground text-center">
                {progress?.stage === 'reading' && 'Reading file from disk...'}
                {progress?.stage === 'loading' && 'Loading compression engine (first time may take a moment)...'}
                {progress?.stage === 'writing' && 'Preparing file for compression...'}
                {progress?.stage === 'compressing' && 'Processing audio...'}
                {progress?.stage === 'finalizing' && 'Almost done...'}
                {!progress?.stage && 'Initializing...'}
              </p>
              {fileSizeMB > 100 && (
                <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-2 rounded">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Large file - this may take several minutes</span>
                </div>
              )}
            </div>
          )}

          {/* Success State */}
          {state === 'success' && result && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-medium">Compression successful!</span>
              </div>
              <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-3 text-sm">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Original:</span>
                    <span className="ml-1 font-medium">{formatFileSize(result.originalSize)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Compressed:</span>
                    <span className="ml-1 font-medium text-green-600">{formatFileSize(result.compressedSize!)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Saved:</span>
                    <span className="ml-1 font-medium text-green-600">{result.compressionRatio!.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {state === 'error' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-red-600">
                <XCircle className="h-5 w-5" />
                <span className="font-medium">Compression failed</span>
              </div>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {state === 'idle' && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleCompress} className="bg-primary hover:bg-primary-hover text-primary-foreground">
                Compress Now
              </Button>
            </>
          )}

          {state === 'compressing' && (
            <Button variant="destructive" onClick={handleCancel}>
              Cancel
            </Button>
          )}

          {state === 'success' && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleUseCompressed} className="bg-green-600 hover:bg-green-700">
                Use Compressed File
              </Button>
            </>
          )}

          {state === 'error' && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleCompress} variant="outline">
                Try Again
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CompressionModal;
