import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import {
  initWhisper,
  type WhisperContext,
} from 'whisper.rn';
import { RealtimeTranscriber } from 'whisper.rn/realtime-transcription/RealtimeTranscriber';
import type { RealtimeTranscribeEvent } from 'whisper.rn/realtime-transcription';
import { AudioPcmStreamAdapter } from '../audio/AudioPcmStreamAdapter';
import {
  ensureModel,
  type ModelDownloadProgress,
} from '../models/modelManager';

export type ModelState =
  | 'idle'
  | 'downloading'
  | 'loading'
  | 'ready'
  | 'error';

export type TranscribeLanguage = 'auto' | 'en' | 'ur';

const SAMPLE_RATE = 16000;

async function requestMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    // iOS shows the system mic permission dialog automatically the first
    // time the native audio engine is started, driven by the
    // NSMicrophoneUsageDescription entry in Info.plist.
    return true;
  }
  const already = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  );
  if (already) return true;

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: 'Microphone permission',
      message:
        'This app needs access to your microphone to transcribe speech on-device.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export function useVoiceTranscriber() {
  const [modelState, setModelState] = useState<ModelState>('idle');
  const [modelError, setModelError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<{
    whisper: number;
    vad: number;
  }>({ whisper: 0, vad: 0 });

  const [isRecording, setIsRecording] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimText, setInterimText] = useState('');

  const [language, setLanguage] = useState<TranscribeLanguage>('auto');
  const languageRef = useRef(language);
  languageRef.current = language;

  const whisperCtxRef = useRef<WhisperContext | null>(null);
  const transcriberRef = useRef<RealtimeTranscriber | null>(null);
  const audioStreamRef = useRef<AudioPcmStreamAdapter | null>(null);
  const mountedRef = useRef(true);

  // ---- Model loading -----------------------------------------------------
  const loadModels = useCallback(async () => {
    setModelState('downloading');
    setModelError(null);
    try {
      const whisperPath = await ensureModel('whisper', (p: ModelDownloadProgress) => {
        if (!mountedRef.current) return;
        setDownloadProgress(prev => ({ ...prev, whisper: p.progress }));
      });
      if (!mountedRef.current) return;
      setModelState('loading');

      const whisperContext = await initWhisper({ filePath: whisperPath });

      if (!mountedRef.current) {
        whisperContext.release().catch(() => undefined);
        return;
      }

      whisperCtxRef.current = whisperContext;
      setModelState('ready');
    } catch (err: any) {
      if (!mountedRef.current) return;
      setModelState('error');
      setModelError(err?.message ?? String(err));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadModels();
    return () => {
      mountedRef.current = false;
      transcriberRef.current?.stop().catch(() => undefined);
      whisperCtxRef.current?.release().catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Recording lifecycle ------------------------------------------------
  const start = useCallback(async () => {
    if (isRecording) return; // guard against double-start
    if (modelState !== 'ready' || !whisperCtxRef.current) return;

    setRuntimeError(null);
    setPermissionDenied(false);

    const granted = await requestMicPermission();
    if (!granted) {
      setPermissionDenied(true);
      return;
    }

    try {
      const audioStream = new AudioPcmStreamAdapter();
      audioStreamRef.current = audioStream;

      const transcriber = new RealtimeTranscriber(
        {
          whisperContext: whisperCtxRef.current,
          audioStream,
        },
        {
          audioSliceSec: 10,
          audioMinSec: 1,
          maxSlicesInMemory: 3,
          realtimeProcessingPauseMs: 250,
          initRealtimeAfterMs: 300,
          promptPreviousSlices: true,
          audioStreamConfig: {
            sampleRate: SAMPLE_RATE,
            channels: 1,
            bitsPerSample: 16,
            audioSource: 6, // VOICE_RECOGNITION (Android)
          },
          transcribeOptions: {
            language: languageRef.current === 'auto' ? undefined : languageRef.current,
          },
        },
        {
          onTranscribe: (event: RealtimeTranscribeEvent) => {
            if (!mountedRef.current) return;
            if (event.type === 'transcribe' && event.data) {
              setInterimText(event.data.result.trim());
            }
          },
          onSliceTranscriptionStabilized: (text: string) => {
            if (!mountedRef.current) return;
            const trimmed = text.trim();
            if (trimmed.length > 0) {
              setFinalTranscript(prev => (prev ? `${prev} ${trimmed}` : trimmed));
            }
            setInterimText('');
          },
          onStatusChange: (active: boolean) => {
            if (!mountedRef.current) return;
            setIsRecording(active);
          },
          onError: (error: string) => {
            if (!mountedRef.current) return;
            setRuntimeError(String(error));
          },
        },
      );

      transcriberRef.current = transcriber;
      await transcriber.start();
    } catch (err: any) {
      setRuntimeError(err?.message ?? String(err));
      setIsRecording(false);
    }
  }, [isRecording, modelState]);

  const stop = useCallback(async () => {
    const transcriber = transcriberRef.current;
    if (!transcriber) return;
    try {
      await transcriber.stop();
    } catch (err: any) {
      setRuntimeError(err?.message ?? String(err));
    } finally {
      setIsRecording(false);
      transcriberRef.current = null;
      audioStreamRef.current = null;
    }
  }, []);

  const clearTranscript = useCallback(() => {
    setFinalTranscript('');
    setInterimText('');
  }, []);

  const retryModelLoad = useCallback(() => {
    loadModels();
  }, [loadModels]);

  return {
    modelState,
    modelError,
    downloadProgress,
    isRecording,
    permissionDenied,
    runtimeError,
    finalTranscript,
    interimText,
    language,
    setLanguage,
    start,
    stop,
    clearTranscript,
    retryModelLoad,
  };
}
