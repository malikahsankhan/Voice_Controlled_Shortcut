/**
 * whisper.rn ships raw TypeScript source under the "react-native" export
 * condition, listed BEFORE the "types" condition in its package.json.
 * With `moduleResolution: "bundler"` + `customConditions: ["react-native"]`
 * (the default React Native TypeScript config), tsc picks that raw-source
 * condition instead of the compiled `.d.ts` files, which pulls in
 * RN/Node ambient globals whisper.rn's own source assumes are present.
 *
 * This is a known upstream packaging quirk in whisper.rn, not a bug in this
 * app. Metro/Babel bundle the app fine regardless (they don't do type
 * resolution). These shims just keep `tsc --noEmit` clean for our own code;
 * they intentionally use loose types since the real shapes are already
 * enforced by whisper.rn's compiled `.d.ts` at the file paths reported by
 * IDE "go to definition".
 */
declare module 'whisper.rn' {
  export type TranscribeResult = {
    result: string;
    segments: Array<{ text: string; t0: number; t1: number }>;
    isAborted?: boolean;
  };

  export type TranscribeOptions = {
    language?: string;
    [key: string]: unknown;
  };

  export class WhisperContext {
    transcribeData(
      data: ArrayBuffer,
      options?: TranscribeOptions,
    ): { stop: () => Promise<void>; promise: Promise<TranscribeResult> };
    release(): Promise<void>;
  }

  export class WhisperVadContext {
    release(): Promise<void>;
  }

  export function initWhisper(options: {
    filePath: string;
  }): Promise<WhisperContext>;

  export function initWhisperVad(options: {
    filePath: string;
    useGpu?: boolean;
    nThreads?: number;
  }): Promise<WhisperVadContext>;
}

declare module '@fugood/react-native-audio-pcm-stream' {
  type AudioRecordOptions = {
    sampleRate: number;
    channels: number;
    bitsPerSample: number;
    audioSource?: number;
    wavFile: string;
    bufferSize?: number;
  };

  const AudioRecord: {
    init(options: AudioRecordOptions): Promise<void>;
    start(): void;
    stop(): Promise<void>;
    on(event: 'data', callback: (data: string) => void): void;
  };

  export default AudioRecord;
}

declare module 'whisper.rn/realtime-transcription' {
  export type RealtimeTranscribeEvent = {
    type: 'start' | 'transcribe' | 'end' | 'error';
    sliceIndex: number;
    data?: { result: string; segments: unknown[]; isAborted?: boolean };
    isCapturing: boolean;
    processTime: number;
    recordingTime: number;
  };

  export type RealtimeTranscriberDependencies = {
    whisperContext: unknown;
    vadContext?: unknown;
    audioStream: unknown;
    fs?: unknown;
  };

  export type RealtimeOptions = {
    audioSliceSec?: number;
    audioMinSec?: number;
    maxSlicesInMemory?: number;
    realtimeProcessingPauseMs?: number;
    initRealtimeAfterMs?: number;
    promptPreviousSlices?: boolean;
    audioStreamConfig?: {
      sampleRate?: number;
      channels?: number;
      bitsPerSample?: number;
      audioSource?: number;
    };
    transcribeOptions?: { language?: string; [key: string]: unknown };
  };

  export type RealtimeTranscriberCallbacks = {
    onTranscribe?: (event: RealtimeTranscribeEvent) => void;
    onSliceTranscriptionStabilized?: (text: string) => void;
    onStatusChange?: (isActive: boolean) => void;
    onError?: (error: string) => void;
  };

  export class RealtimeTranscriber {
    constructor(
      dependencies: RealtimeTranscriberDependencies,
      options?: RealtimeOptions,
      callbacks?: RealtimeTranscriberCallbacks,
    );
    start(): Promise<void>;
    stop(): Promise<void>;
  }
}

declare module 'whisper.rn/realtime-transcription/RealtimeTranscriber' {
  export class RealtimeTranscriber {
    constructor(
      dependencies: {
        whisperContext: unknown;
        vadContext?: unknown;
        audioStream: unknown;
        fs?: unknown;
      },
      options?: Record<string, unknown>,
      callbacks?: Record<string, (...args: any[]) => void>,
    );
    start(): Promise<void>;
    stop(): Promise<void>;
  }
}

declare module 'whisper.rn/realtime-transcription/adapters/AudioPcmStreamAdapter' {
  export class AudioPcmStreamAdapter {
    initialize(config: {
      sampleRate?: number;
      channels?: number;
      bitsPerSample?: number;
      bufferSize?: number;
      audioSource?: number;
    }): Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    isRecording(): boolean;
    onData(callback: (data: unknown) => void): void;
    onError(callback: (error: string) => void): void;
    onStatusChange(callback: (isRecording: boolean) => void): void;
    release(): Promise<void>;
  }
}
