import LiveAudioStream from '@fugood/react-native-audio-pcm-stream';
import { Buffer } from 'safe-buffer';

type AudioStreamConfig = {
  sampleRate?: number;
  channels?: number;
  bitsPerSample?: number;
  bufferSize?: number;
  audioSource?: number;
};

type AudioStreamData = {
  data: Uint8Array;
  sampleRate: number;
  channels: number;
  timestamp: number;
};

function base64ToUint8Array(base64: string): Uint8Array {
  const buffer = Buffer.from(base64, 'base64');
  return Uint8Array.from(buffer as unknown as number[]);
}

export class AudioPcmStreamAdapter {
  private isInitialized = false;
  private recording = false;
  private config: AudioStreamConfig | null = null;
  private dataCallback?: (data: AudioStreamData) => void;
  private errorCallback?: (error: string) => void;
  private statusCallback?: (isRecording: boolean) => void;

  async initialize(config: AudioStreamConfig): Promise<void> {
    if (this.isInitialized) {
      await this.release();
    }

    try {
      this.config = config;
      await LiveAudioStream.init({
        sampleRate: config.sampleRate || 16000,
        channels: config.channels || 1,
        bitsPerSample: config.bitsPerSample || 16,
        audioSource: config.audioSource || 6,
        bufferSize: config.bufferSize || 16 * 1024,
        wavFile: '',
      });
      LiveAudioStream.on('data', this.handleAudioData);
      this.isInitialized = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.errorCallback?.(message);
      throw new Error(`Failed to initialize LiveAudioStream: ${message}`);
    }
  }

  async start(): Promise<void> {
    if (!this.isInitialized || this.recording) return;
    try {
      LiveAudioStream.start();
      this.recording = true;
      this.statusCallback?.(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.errorCallback?.(message);
      throw new Error(`Failed to start recording: ${message}`);
    }
  }

  async stop(): Promise<void> {
    if (!this.recording) return;
    await LiveAudioStream.stop();
    this.recording = false;
    this.statusCallback?.(false);
  }

  isRecording(): boolean {
    return this.recording;
  }

  onData(callback: (data: AudioStreamData) => void): void {
    this.dataCallback = callback;
  }

  onError(callback: (error: string) => void): void {
    this.errorCallback = callback;
  }

  onStatusChange(callback: (isRecording: boolean) => void): void {
    this.statusCallback = callback;
  }

  async release(): Promise<void> {
    if (this.recording) await this.stop();
    this.isInitialized = false;
    this.config = null;
    this.dataCallback = undefined;
    this.errorCallback = undefined;
    this.statusCallback = undefined;
  }

  private handleAudioData = (base64Data: string): void => {
    if (!this.dataCallback) return;
    try {
      const data = base64ToUint8Array(base64Data);
      this.dataCallback({
        data,
        sampleRate: this.config?.sampleRate || 16000,
        channels: this.config?.channels || 1,
        timestamp: Date.now(),
      });
    } catch (error) {
      this.errorCallback?.(error instanceof Error ? error.message : String(error));
    }
  };
}
