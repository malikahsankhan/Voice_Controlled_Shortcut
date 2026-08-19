module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '^@dr\\.pogodin/react-native-fs$': '<rootDir>/__mocks__/react-native-fs.js',
    '^@fugood/react-native-audio-pcm-stream$': '<rootDir>/__mocks__/AudioPcmStreamAdapter.js',
    '^whisper\\.rn$': '<rootDir>/node_modules/whisper.rn/lib/commonjs/jest-mock.js',
    '^whisper\\.rn/realtime-transcription$': '<rootDir>/node_modules/whisper.rn/lib/commonjs/realtime-transcription/index.js',
    '^whisper\\.rn/realtime-transcription/RealtimeTranscriber$': '<rootDir>/node_modules/whisper.rn/lib/commonjs/realtime-transcription/RealtimeTranscriber.js',
    '^whisper\\.rn/realtime-transcription/adapters/AudioPcmStreamAdapter$': '<rootDir>/__mocks__/AudioPcmStreamAdapter.js',
  },
};
