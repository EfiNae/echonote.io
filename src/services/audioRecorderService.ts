
/**
 * Manages audio recording functionality
 */
export class AudioRecorderService {
  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private selectedMimeType: string = '';

  constructor(
    private onChunkAvailable: (chunk: Blob) => void,
    private onRecordingComplete: (chunks: Blob[], mimeType: string) => void
  ) {}

  /**
   * Starts recording audio
   */
  async startRecording(): Promise<void> {
    try {
      // Get user media stream
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true 
      });
      
      // Find supported MIME type
      const mimeTypes = [
        'audio/mpeg',
        'audio/mp4',
        'audio/aac',
        'audio/webm'
      ];

      this.selectedMimeType = '';
      for (const mimeType of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          this.selectedMimeType = mimeType;
          break;
        }
      }

      if (!this.selectedMimeType) {
        throw new Error('No supported audio MIME type found');
      }

      console.log('Using MIME type:', this.selectedMimeType);
      
      // Create media recorder
      this.mediaRecorder = new MediaRecorder(this.stream, { 
        mimeType: this.selectedMimeType,
        audioBitsPerSecond: 128000
      });
      
      this.chunks = [];

      // Handle data available event
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
          this.onChunkAvailable(event.data);
        }
      };

      // Handle recording stopped event
      this.mediaRecorder.onstop = () => {
        console.log('MediaRecorder stopped, chunks:', this.chunks.length);
        this.onRecordingComplete(this.chunks, this.selectedMimeType);
      };

      // Start recording
      this.mediaRecorder.start(1000);
      
      return Promise.resolve();
    } catch (error) {
      console.error('Error starting recording:', error);
      throw error;
    }
  }

  /**
   * Pauses the recording
   */
  pauseRecording(): void {
    if (this.mediaRecorder?.state === 'recording') {
      this.mediaRecorder.pause();
    }
  }

  /**
   * Resumes the recording
   */
  resumeRecording(): void {
    if (this.mediaRecorder?.state === 'paused') {
      this.mediaRecorder.resume();
    }
  }

  /**
   * Stops the recording
   */
  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      console.log('Stopping media recorder...');
      this.mediaRecorder.stop();
      
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }
    }
  }

  /**
   * Returns the current state of the recorder
   */
  getState(): 'inactive' | 'recording' | 'paused' {
    return this.mediaRecorder?.state || 'inactive';
  }
}
