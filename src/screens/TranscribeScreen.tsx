import React from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useVoiceTranscriber } from '../hooks/useVoiceTranscriber';

const LANGUAGES: { id: 'auto' | 'en' | 'ur'; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'en', label: 'English' },
  { id: 'ur', label: 'Urdu' },
];

function ModelLoadingView({
  downloadProgress,
  modelState,
  modelError,
  onRetry,
}: {
  downloadProgress: { whisper: number; vad: number };
  modelState: string;
  modelError: string | null;
  onRetry: () => void;
}) {
  if (modelState === 'error') {
    return (
      <View style={styles.centerFill}>
        <Text style={styles.errorTitle}>Couldn't load the model</Text>
        <Text style={styles.errorText}>{modelError}</Text>
        <Pressable style={styles.retryButton} onPress={onRetry}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const label = modelState === 'downloading' ? 'Downloading speech model…' : 'Loading model…';
  const showBar = modelState === 'downloading';

  return (
    <View style={styles.centerFill}>
      <ActivityIndicator size="large" color="#4F7CFF" />
      <Text style={styles.loadingLabel}>{label}</Text>
      {showBar && (
        <>
          <Text style={styles.progressText}>
            Whisper model: {downloadProgress.whisper}%
          </Text>
          <Text style={styles.progressText}>
            Voice detector: {downloadProgress.vad}%
          </Text>
          <Text style={styles.hintText}>
            One-time download (~150MB). After this, transcription works fully
            offline.
          </Text>
        </>
      )}
    </View>
  );
}

export default function TranscribeScreen() {
  const {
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
  } = useVoiceTranscriber();

  const modelReady = modelState === 'ready';

  const onMicPress = () => {
    if (isRecording) {
      stop();
    } else {
      start();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Live Transcription</Text>
      <Text style={styles.subtitle}>
        On-device · offline · English &amp; Urdu (Whisper base)
      </Text>

      {!modelReady ? (
        <ModelLoadingView
          downloadProgress={downloadProgress}
          modelState={modelState}
          modelError={modelError}
          onRetry={retryModelLoad}
        />
      ) : (
        <>
          <View style={styles.languageRow}>
            {LANGUAGES.map(l => (
              <Pressable
                key={l.id}
                onPress={() => setLanguage(l.id)}
                disabled={isRecording}
                style={[
                  styles.languageChip,
                  language === l.id && styles.languageChipActive,
                  isRecording && styles.languageChipDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.languageChipText,
                    language === l.id && styles.languageChipTextActive,
                  ]}
                >
                  {l.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                isRecording ? styles.statusDotActive : styles.statusDotIdle,
              ]}
            />
            <Text style={styles.statusText}>
              {isRecording ? 'Recording…' : 'Idle'}
            </Text>
          </View>

          {permissionDenied && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                Microphone permission was denied. Please enable it in system
                settings to use live transcription.
              </Text>
              <Pressable onPress={() => Linking.openSettings()}>
                <Text style={styles.warningLink}>Open Settings</Text>
              </Pressable>
            </View>
          )}

          {runtimeError && !permissionDenied && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>{runtimeError}</Text>
            </View>
          )}

          <ScrollView
            style={styles.transcriptBox}
            contentContainerStyle={styles.transcriptContent}
          >
            {finalTranscript.length === 0 && interimText.length === 0 ? (
              <Text style={styles.placeholderText}>
                Tap the microphone and start speaking…
              </Text>
            ) : (
              <Text style={styles.transcriptText}>
                {finalTranscript}
                {interimText.length > 0 && (
                  <Text style={styles.interimText}>
                    {finalTranscript.length > 0 ? ' ' : ''}
                    {interimText}
                  </Text>
                )}
              </Text>
            )}
          </ScrollView>

          <View style={styles.controlsRow}>
            <Pressable
              style={styles.clearButton}
              onPress={clearTranscript}
              disabled={finalTranscript.length === 0 && interimText.length === 0}
            >
              <Text style={styles.clearButtonText}>Clear</Text>
            </Pressable>

            <Pressable
              onPress={onMicPress}
              style={[styles.micButton, isRecording && styles.micButtonActive]}
            >
              <View style={isRecording ? styles.stopIcon : styles.micIcon} />
            </Pressable>

            <Pressable
              style={styles.actionLabel}
              onPress={onMicPress}
            >
              <Text style={styles.actionLabelText}>
                {isRecording ? 'Stop Recording' : 'Start Recording'}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0E1116',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 24 : 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
  },
  subtitle: {
    color: '#8A93A3',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  loadingLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    marginTop: 16,
  },
  progressText: {
    color: '#8A93A3',
    fontSize: 13,
    marginTop: 8,
  },
  hintText: {
    color: '#5A6373',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#FF6B6B',
    fontSize: 18,
    fontWeight: '600',
  },
  errorText: {
    color: '#8A93A3',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#4F7CFF',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  languageRow: {
    flexDirection: 'row',
    marginBottom: 14,
    gap: 8,
  },
  languageChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1B2028',
    borderWidth: 1,
    borderColor: '#2A313D',
  },
  languageChipActive: {
    backgroundColor: '#4F7CFF',
    borderColor: '#4F7CFF',
  },
  languageChipDisabled: {
    opacity: 0.5,
  },
  languageChipText: {
    color: '#8A93A3',
    fontSize: 13,
    fontWeight: '500',
  },
  languageChipTextActive: {
    color: '#FFFFFF',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusDotIdle: {
    backgroundColor: '#5A6373',
  },
  statusDotActive: {
    backgroundColor: '#FF4D4D',
  },
  statusText: {
    color: '#8A93A3',
    fontSize: 13,
  },
  warningBox: {
    backgroundColor: '#2A1B1B',
    borderColor: '#5A2A2A',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  warningText: {
    color: '#FF9E9E',
    fontSize: 13,
  },
  warningLink: {
    color: '#4F7CFF',
    fontSize: 13,
    marginTop: 6,
    fontWeight: '600',
  },
  transcriptBox: {
    flex: 1,
    backgroundColor: '#151A21',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#232A34',
  },
  transcriptContent: {
    padding: 16,
  },
  placeholderText: {
    color: '#5A6373',
    fontSize: 15,
  },
  transcriptText: {
    color: '#E6E9EF',
    fontSize: 17,
    lineHeight: 26,
  },
  interimText: {
    color: '#7A8AAB',
    fontStyle: 'italic',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
  },
  clearButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  clearButtonText: {
    color: '#8A93A3',
    fontSize: 14,
    fontWeight: '500',
  },
  micButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#4F7CFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonActive: {
    backgroundColor: '#E64848',
  },
  micIcon: {
    width: 22,
    height: 30,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  stopIcon: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  actionLabel: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 70,
  },
  actionLabelText: {
    color: '#8A93A3',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
  },
});
