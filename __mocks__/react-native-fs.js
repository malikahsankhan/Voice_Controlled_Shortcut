const modelDirectory = '/mock-documents/whisper-models';

module.exports = {
  DocumentDirectoryPath: '/mock-documents',
  exists: async path => path === modelDirectory || path.endsWith('.bin'),
  mkdir: async () => undefined,
  stat: async () => ({ size: 1024 * 1024 }),
  unlink: async () => undefined,
  moveFile: async () => undefined,
  downloadFile: () => ({ promise: Promise.resolve({ statusCode: 200 }) }),
};
