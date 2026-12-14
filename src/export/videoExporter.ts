import {
  AspectRatioId,
  ExportProgress,
  ExportResult,
  ResolutionTier,
  getExportDimensions,
} from '../studio/schema';
import { StudioEngine } from '../studio/StudioEngine';
import { renderBlittedFrame } from './motionBlur';

function pickSupportedWebmMime(transparent: boolean): string {
  const candidates = transparent
    ? ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? 'video/webm';
}

export async function exportWebmVideo(
  engine: StudioEngine,
  options: {
    aspectRatio: AspectRatioId;
    resolution: ResolutionTier;
    fps: 24 | 30 | 60;
    bitrateMbps: 8 | 16 | 24;
    transparent: boolean;
    motionBlur: boolean;
    signal?: AbortSignal;
    onProgress?: (progress: ExportProgress) => void;
  }
): Promise<ExportResult> {
  const { width, height } = getExportDimensions(options.aspectRatio, options.resolution);
  const durationSec = engine.getDurationSec();
  const totalFrames = Math.max(2, Math.round(durationSec * options.fps));
  const frameDeltaNorm = 1 / Math.max(1, totalFrames - 1);

  const blitCanvas = document.createElement('canvas');
  blitCanvas.width = width;
  blitCanvas.height = height;
  const blitCtx = blitCanvas.getContext('2d');
  if (!blitCtx) {
    throw new Error('Failed to create 2D blit canvas for video export.');
  }

  const stream = blitCanvas.captureStream(options.fps);
  const videoTrack = stream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };
  const mimeType = pickSupportedWebmMime(options.transparent);

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: options.bitrateMbps * 1_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      if (chunks.length === 0) {
        reject(new Error('Recorded video produced 0 bytes.'));
        return;
      }
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('MediaRecorder encountered an encoding error.'));
    };
  });

  options.onProgress?.({
    phase: 'preparing',
    progress: 0,
    currentFrame: 0,
    totalFrames,
  });

  engine.beginOfflineCapture(width, height, options.transparent);
  recorder.start(250);

  const frameIntervalMs = 1000 / options.fps;

  try {
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (options.signal?.aborted) {
        throw new Error('Export cancelled.');
      }

      const t = totalFrames <= 1 ? 0 : frameIdx / (totalFrames - 1);
      await renderBlittedFrame(
        engine,
        blitCtx,
        width,
        height,
        t,
        frameDeltaNorm,
        options.motionBlur
      );

      if (typeof videoTrack?.requestFrame === 'function') {
        videoTrack.requestFrame();
      }

      options.onProgress?.({
        phase: 'rendering',
        progress: (frameIdx + 1) / totalFrames,
        currentFrame: frameIdx + 1,
        totalFrames,
      });

      await new Promise((r) => window.setTimeout(r, Math.max(8, Math.round(frameIntervalMs * 0.65))));
    }

    options.onProgress?.({
      phase: 'encoding',
      progress: 0.98,
      currentFrame: totalFrames,
      totalFrames,
    });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    const blob = await stopPromise;
    options.onProgress?.({
      phase: 'done',
      progress: 1,
      currentFrame: totalFrames,
      totalFrames,
    });

    return {
      blob,
      filename: `mockstage-${options.fps}fps-${Date.now()}.webm`,
      mimeType,
      width,
      height,
    };
  } finally {
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    for (const track of stream.getTracks()) {
      track.stop();
    }
    engine.endOfflineCapture();
  }
}
