class AudioPcmStreamAdapter {
  async initialize() {}

  async start() {}

  async stop() {}

  isRecording() {
    return false;
  }

  onData() {}

  onError() {}

  onStatusChange() {}

  async release() {}
}

module.exports = {
  AudioPcmStreamAdapter,
  default: {
    init: async () => undefined,
    start: () => undefined,
    stop: async () => undefined,
    on: () => undefined,
  },
};
