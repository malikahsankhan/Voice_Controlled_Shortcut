/**
 * Handles downloading and caching the on-device Whisper (ASR) and Silero (VAD)
 * GGML model files used for fully offline, on-device speech transcription.
 *
 * Models are NOT bundled with the app (they are too large for a git repo /
 * app bundle). On first run they are downloaded once from Hugging Face and
 * cached under the app's Documents directory. Every subsequent launch just
 * reuses the cached file, so the app works fully offline after that.
 */
import * as RNFS from '@dr.pogodin/react-native-fs';
import type { DownloadProgressCallbackResultT } from '@dr.pogodin/react-native-fs';

// Multilingual "base" Whisper model (~148MB). The multilingual variant keeps
// English and Urdu support with better recognition accuracy than tiny.
export const WHISPER_MODEL_FILENAME = 'ggml-base.bin';
export const WHISPER_MODEL_URL =
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin';

// Silero VAD model used to detect speech start/end so we only transcribe
// speech (and can auto-slice on pauses instead of on a fixed timer). This
// file is tiny (~900KB).
export const VAD_MODEL_FILENAME = 'ggml-silero-v6.2.0.bin';
export const VAD_MODEL_URL =
  'https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v6.2.0.bin';

export const MODELS_DIR = `${RNFS.DocumentDirectoryPath}/whisper-models`;

export type ModelDownloadProgress = {
  filename: string;
  bytesWritten: number;
  contentLength: number;
  progress: number; // 0-100
};

export type ModelId = 'whisper' | 'vad';

const MODEL_DEFS: Record<
  ModelId,
  { filename: string; url: string; label: string }
> = {
  whisper: {
    filename: WHISPER_MODEL_FILENAME,
    url: WHISPER_MODEL_URL,
    label: 'Whisper base (speech-to-text)',
  },
  vad: {
    filename: VAD_MODEL_FILENAME,
    url: VAD_MODEL_URL,
    label: 'Silero VAD (voice detection)',
  },
};

function localPathFor(id: ModelId): string {
  return `${MODELS_DIR}/${MODEL_DEFS[id].filename}`;
}

async function ensureModelsDir(): Promise<void> {
  const exists = await RNFS.exists(MODELS_DIR);
  if (!exists) {
    await RNFS.mkdir(MODELS_DIR);
  }
}

/** Returns true if the given model has already been downloaded to disk. */
export async function isModelDownloaded(id: ModelId): Promise<boolean> {
  try {
    const path = localPathFor(id);
    const exists = await RNFS.exists(path);
    if (!exists) return false;
    // Guard against a previous partial/failed download leaving a 0-byte file.
    const stat = await RNFS.stat(path);
    return stat.size > 1024;
  } catch {
    return false;
  }
}

/**
 * Downloads a model to local storage if it isn't already present.
 * Downloads to a temporary `.part` file first and only renames it into
 * place on success, so a crashed/interrupted download can never look like
 * a valid cached model on the next launch.
 */
export async function ensureModel(
  id: ModelId,
  onProgress?: (p: ModelDownloadProgress) => void,
): Promise<string> {
  await ensureModelsDir();
  const def = MODEL_DEFS[id];
  const destPath = localPathFor(id);

  if (await isModelDownloaded(id)) {
    return destPath;
  }

  const tmpPath = `${destPath}.part`;
  // Clean up any leftover partial file from a previous failed attempt.
  if (await RNFS.exists(tmpPath)) {
    await RNFS.unlink(tmpPath).catch(() => undefined);
  }

  const { promise } = RNFS.downloadFile({
    fromUrl: def.url,
    toFile: tmpPath,
    background: true,
    discretionary: true,
    progressDivider: 5,
    begin: () => {},
    progress: (res: DownloadProgressCallbackResultT) => {
      onProgress?.({
        filename: def.filename,
        bytesWritten: res.bytesWritten,
        contentLength: res.contentLength,
        progress:
          res.contentLength > 0
            ? Math.round((res.bytesWritten / res.contentLength) * 100)
            : 0,
      });
    },
  });

  const result = await promise;
  if (result.statusCode && result.statusCode >= 400) {
    await RNFS.unlink(tmpPath).catch(() => undefined);
    throw new Error(
      `Failed to download ${def.label} (HTTP ${result.statusCode}). Check your internet connection and try again.`,
    );
  }

  await RNFS.moveFile(tmpPath, destPath);
  return destPath;
}

export function getModelLabel(id: ModelId): string {
  return MODEL_DEFS[id].label;
}
