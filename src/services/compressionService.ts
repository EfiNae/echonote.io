import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';

// Singleton FFmpeg instance
let ffmpeg: FFmpeg | null = null;
let isLoading = false;
let loadPromise: Promise<FFmpeg> | null = null;

// Current compression abort controller
let currentAbortController: AbortController | null = null;

export interface CompressionProgress {
  stage: 'reading' | 'loading' | 'writing' | 'compressing' | 'finalizing';
  progress: number; // 0-100
  message: string;
}

export interface CompressionResult {
  success: boolean;
  compressedFile?: File;
  originalSize: number;
  compressedSize?: number;
  compressionRatio?: number;
  error?: string;
}

/**
 * Read a file with progress reporting using FileReader
 */
async function readFileWithProgress(
  file: File,
  onProgress: (progress: number) => void,
  abortSignal?: AbortSignal
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    // Check if already aborted
    if (abortSignal?.aborted) {
      reject(new Error('Compression cancelled'));
      return;
    }

    const reader = new FileReader();

    // Handle abort
    const abortHandler = () => {
      reader.abort();
      reject(new Error('Compression cancelled'));
    };

    if (abortSignal) {
      abortSignal.addEventListener('abort', abortHandler);
    }

    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress((event.loaded / event.total) * 100);
      }
    };

    reader.onload = () => {
      if (abortSignal) {
        abortSignal.removeEventListener('abort', abortHandler);
      }
      resolve(new Uint8Array(reader.result as ArrayBuffer));
    };

    reader.onerror = () => {
      if (abortSignal) {
        abortSignal.removeEventListener('abort', abortHandler);
      }
      reject(reader.error || new Error('Failed to read file'));
    };

    reader.onabort = () => {
      if (abortSignal) {
        abortSignal.removeEventListener('abort', abortHandler);
      }
      reject(new Error('Compression cancelled'));
    };

    reader.readAsArrayBuffer(file);
  });
}

// Audio compression presets optimized for speech transcription
const COMPRESSION_PRESETS = {
  speech: {
    // Optimal for Whisper: mono, 16kHz, 64kbps
    audioChannels: 1,
    sampleRate: 16000,
    bitrate: '64k',
  },
  balanced: {
    // Better quality: mono, 22kHz, 96kbps
    audioChannels: 1,
    sampleRate: 22050,
    bitrate: '96k',
  },
  quality: {
    // Higher quality: stereo, 44.1kHz, 128kbps
    audioChannels: 2,
    sampleRate: 44100,
    bitrate: '128k',
  },
};

/**
 * Get the FFmpeg instance, loading it if necessary
 */
async function getFFmpeg(onProgress?: (progress: CompressionProgress) => void): Promise<FFmpeg> {
  // Return existing instance if loaded
  if (ffmpeg && ffmpeg.loaded) {
    return ffmpeg;
  }

  // Wait for existing load operation
  if (isLoading && loadPromise) {
    return loadPromise;
  }

  // Start new load operation
  isLoading = true;

  loadPromise = (async () => {
    console.log('[FFmpeg Debug] 1. Starting load process');

    onProgress?.({
      stage: 'loading',
      progress: 0,
      message: 'Loading compression engine...',
    });

    console.log('[FFmpeg Debug] 2. Creating FFmpeg instance');
    const ff = new FFmpeg();

    // Set up progress handler for loading
    ff.on('log', ({ message }) => {
      console.log('[FFmpeg]', message);
    });

    // Load FFmpeg with CDN URLs (jsdelivr recommended per official docs)
    const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

    console.log('[FFmpeg Debug] 3. Fetching coreURL...');
    const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
    console.log('[FFmpeg Debug] 4. coreURL ready:', coreURL.substring(0, 50));

    console.log('[FFmpeg Debug] 5. Fetching wasmURL (~31MB, may take a moment)...');
    const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
    console.log('[FFmpeg Debug] 6. wasmURL ready:', wasmURL.substring(0, 50));

    console.log('[FFmpeg Debug] 7. Calling ff.load()...');
    try {
      await ff.load({ coreURL, wasmURL });
      console.log('[FFmpeg Debug] 8. ff.load() completed!');
    } catch (loadError) {
      console.error('[FFmpeg Debug] ERROR in ff.load():', loadError);
      throw loadError;
    }

    onProgress?.({
      stage: 'loading',
      progress: 100,
      message: 'Compression engine ready',
    });

    ffmpeg = ff;
    isLoading = false;

    return ff;
  })();

  return loadPromise;
}

/**
 * Get the file extension from a file name or MIME type
 */
function getFileExtension(file: File): string {
  // Try to get from file name first
  const nameParts = file.name.split('.');
  if (nameParts.length > 1) {
    return nameParts.pop()!.toLowerCase();
  }

  // Fallback to MIME type
  const mimeMap: Record<string, string> = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/wav': 'wav',
    'audio/wave': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/aac': 'aac',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'video/x-msvideo': 'avi',
  };

  return mimeMap[file.type] || 'mp3';
}

/**
 * Check if a file is a video file
 */
function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') ||
    ['mp4', 'mov', 'avi', 'webm', 'mkv'].includes(getFileExtension(file));
}

/**
 * Compress an audio or video file for speech transcription
 */
export async function compressAudioFile(
  file: File,
  preset: keyof typeof COMPRESSION_PRESETS = 'speech',
  onProgress?: (progress: CompressionProgress) => void
): Promise<CompressionResult> {
  const originalSize = file.size;

  // Create abort controller for this compression
  currentAbortController = new AbortController();
  const abortSignal = currentAbortController.signal;

  try {
    // Stage 1: Reading file (0-20%)
    onProgress?.({
      stage: 'reading',
      progress: 0,
      message: 'Reading file...',
    });

    const fileData = await readFileWithProgress(
      file,
      (readProgress) => {
        const progress = Math.round(readProgress * 0.2); // 0-20%
        onProgress?.({
          stage: 'reading',
          progress,
          message: `Reading file... ${progress}%`,
        });
      },
      abortSignal
    );

    // Check if cancelled
    if (abortSignal.aborted) {
      throw new Error('Compression cancelled');
    }

    // Stage 2: Loading FFmpeg engine (20-30%)
    onProgress?.({
      stage: 'loading',
      progress: 20,
      message: 'Loading compression engine...',
    });

    const ff = await getFFmpeg((loadProgress) => {
      if (loadProgress.stage === 'loading') {
        const progress = 20 + (loadProgress.progress * 0.1); // 20-30%
        onProgress?.({
          stage: 'loading',
          progress: Math.round(progress),
          message: loadProgress.message,
        });
      }
    });

    // Check if cancelled
    if (abortSignal.aborted) {
      throw new Error('Compression cancelled');
    }

    // Stage 3: Writing to virtual filesystem (30-40%)
    onProgress?.({
      stage: 'writing',
      progress: 30,
      message: 'Preparing file for compression...',
    });

    const inputExt = getFileExtension(file);
    const inputFileName = `input.${inputExt}`;
    const outputFileName = 'output.mp3';

    await ff.writeFile(inputFileName, fileData);

    onProgress?.({
      stage: 'writing',
      progress: 40,
      message: 'File prepared',
    });

    // Check if cancelled
    if (abortSignal.aborted) {
      await ff.deleteFile(inputFileName).catch(() => {});
      throw new Error('Compression cancelled');
    }

    // Stage 4: Compressing (40-90%)
    onProgress?.({
      stage: 'compressing',
      progress: 40,
      message: 'Compressing audio...',
    });

    // Set up progress tracking for ffmpeg
    let lastProgress = 40;
    const progressHandler = ({ progress }: { progress: number }) => {
      const currentProgress = Math.min(40 + (progress * 50), 90); // 40-90%
      if (currentProgress > lastProgress) {
        lastProgress = currentProgress;
        onProgress?.({
          stage: 'compressing',
          progress: Math.round(currentProgress),
          message: `Compressing... ${Math.round(currentProgress)}%`,
        });
      }
    };

    ff.on('progress', progressHandler);

    // Build FFmpeg command based on preset
    const settings = COMPRESSION_PRESETS[preset];
    const ffmpegArgs = [
      '-i', inputFileName,
      '-vn', // Remove video stream (extract audio only)
      '-ac', String(settings.audioChannels),
      '-ar', String(settings.sampleRate),
      '-b:a', settings.bitrate,
      '-map', '0:a', // Map only audio stream
      outputFileName,
    ];

    // Run compression
    await ff.exec(ffmpegArgs);

    // Remove progress handler
    ff.off('progress', progressHandler);

    // Check if cancelled
    if (abortSignal.aborted) {
      await ff.deleteFile(inputFileName).catch(() => {});
      await ff.deleteFile(outputFileName).catch(() => {});
      throw new Error('Compression cancelled');
    }

    // Stage 5: Finalizing (90-100%)
    onProgress?.({
      stage: 'finalizing',
      progress: 90,
      message: 'Finalizing...',
    });

    // Read the output file
    const outputData = await ff.readFile(outputFileName);

    // Clean up virtual file system
    await ff.deleteFile(inputFileName);
    await ff.deleteFile(outputFileName);

    // Create a new File object with the compressed data
    const compressedBlob = new Blob([outputData], { type: 'audio/mpeg' });
    const compressedFile = new File(
      [compressedBlob],
      file.name.replace(/\.[^/.]+$/, '') + '_compressed.mp3',
      { type: 'audio/mpeg' }
    );

    const compressedSize = compressedFile.size;
    const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100;

    onProgress?.({
      stage: 'finalizing',
      progress: 100,
      message: 'Compression complete!',
    });

    currentAbortController = null;

    return {
      success: true,
      compressedFile,
      originalSize,
      compressedSize,
      compressionRatio,
    };
  } catch (error) {
    currentAbortController = null;
    console.error('Compression error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown compression error';

    return {
      success: false,
      originalSize,
      error: errorMessage,
    };
  }
}

/**
 * Cancel the current compression operation
 */
export function cancelCompression(): void {
  if (currentAbortController) {
    currentAbortController.abort();
    currentAbortController = null;
  }
}

/**
 * Format bytes to human-readable string
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Estimate compressed file size based on duration and preset
 */
export function estimateCompressedSize(
  originalSize: number,
  durationSeconds: number,
  preset: keyof typeof COMPRESSION_PRESETS = 'speech'
): number {
  const settings = COMPRESSION_PRESETS[preset];
  const bitrateKbps = parseInt(settings.bitrate);
  // Bitrate in kbps * duration in seconds / 8 = size in KB
  return (bitrateKbps * durationSeconds) / 8 * 1024;
}

/**
 * Check if file needs compression (exceeds size limit)
 */
export function needsCompression(file: File, maxSizeMB: number = 60): boolean {
  return file.size > maxSizeMB * 1024 * 1024;
}

/**
 * Get estimated compression time based on file size
 */
export function estimateCompressionTime(fileSizeMB: number): string {
  // Rough estimate: ~1 second per 2MB on modern hardware
  const estimatedSeconds = Math.ceil(fileSizeMB / 2);

  if (estimatedSeconds < 60) {
    return `~${estimatedSeconds} seconds`;
  } else {
    const minutes = Math.ceil(estimatedSeconds / 60);
    return `~${minutes} minute${minutes > 1 ? 's' : ''}`;
  }
}
