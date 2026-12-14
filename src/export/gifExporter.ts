import { AspectRatioId, ExportProgress, ExportResult, getExportDimensions } from '../studio/schema';
import { StudioEngine } from '../studio/StudioEngine';
import type { GifWorkerInput, GifWorkerOutput } from './gifWorker';
import { renderBlittedFrame } from './motionBlur';

export async function exportLoopingGif(
  engine: StudioEngine,
  options: {
    aspectRatio: AspectRatioId;
    width: 480 | 640 | 800;
    fps: 15 | 24;
    transparent: boolean;
    motionBlur: boolean;
    signal?: AbortSignal;
    onProgress?: (progress: ExportProgress) => void;
  }
): Promise<ExportResult> {
  const { width, height } = getExportDimensions(options.aspectRatio, options.width);
  const durationSec = engine.getDurationSec();
  const totalFrames = Math.max(4, Math.round(durationSec * options.fps));
  const delayCs = Math.max(2, Math.round(100 / options.fps));
  const frameDeltaNorm = 1 / totalFrames;

  const readCanvas = document.createElement('canvas');
  readCanvas.width = width;
  readCanvas.height = height;
  const readCtx = readCanvas.getContext('2d', { willReadFrequently: true });
  if (!readCtx) {
    throw new Error('Failed to create 2D canvas context for GIF export.');
  }

  const frameBuffers: ArrayBuffer[] = [];

  options.onProgress?.({
    phase: 'preparing',
    progress: 0,
    currentFrame: 0,
    totalFrames,
  });

  engine.beginOfflineCapture(width, height, options.transparent);
  try {
    for (let i = 0; i < totalFrames; i++) {
      if (options.signal?.aborted) {
        throw new Error('Export cancelled.');
      }
      const t = i / totalFrames;
      await renderBlittedFrame(
        engine,
        readCtx,
        width,
        height,
        t,
        frameDeltaNorm,
        options.motionBlur
      );
      const imgData = readCtx.getImageData(0, 0, width, height);
      const copy = new Uint8ClampedArray(imgData.data.length);
      copy.set(imgData.data);
      frameBuffers.push(copy.buffer);

      options.onProgress?.({
        phase: 'rendering',
        progress: ((i + 1) / totalFrames) * 0.5,
        currentFrame: i + 1,
        totalFrames,
      });

      if (i % 4 === 0) {
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }
  } finally {
    engine.endOfflineCapture();
  }

  const worker = new Worker(new URL('./gifWorker.ts', import.meta.url), { type: 'module' });

  try {
    const encodedBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const onAbort = () => {
        reject(new Error('Export cancelled.'));
      };
      options.signal?.addEventListener('abort', onAbort, { once: true });

      worker.onmessage = (ev: MessageEvent<GifWorkerOutput>) => {
        const msg = ev.data;
        if (msg.type === 'progress') {
          options.onProgress?.({
            phase: 'encoding',
            progress: 0.5 + (msg.currentFrame / msg.totalFrames) * 0.5,
            currentFrame: msg.currentFrame,
            totalFrames: msg.totalFrames,
          });
        } else if (msg.type === 'done') {
          options.signal?.removeEventListener('abort', onAbort);
          resolve(msg.buffer);
        }
      };

      worker.onerror = (err) => {
        options.signal?.removeEventListener('abort', onAbort);
        reject(new Error(err.message || 'GIF Worker failed during encoding.'));
      };

      const input: GifWorkerInput = {
        width,
        height,
        delayCs,
        transparent: options.transparent,
        frameBuffers,
      };
      worker.postMessage(input, { transfer: frameBuffers });
    });

    const blob = new Blob([encodedBuffer], { type: 'image/gif' });
    options.onProgress?.({
      phase: 'done',
      progress: 1,
      currentFrame: totalFrames,
      totalFrames,
    });

    return {
      blob,
      filename: `mockstage-readme-${width}w-${options.fps}fps-${Date.now()}.gif`,
      mimeType: 'image/gif',
      width,
      height,
    };
  } finally {
    worker.terminate();
  }
}
