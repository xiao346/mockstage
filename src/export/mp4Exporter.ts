import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  AspectRatioId,
  ExportProgress,
  ExportResult,
  ResolutionTier,
  getExportDimensions,
} from '../studio/schema';
import { StudioEngine } from '../studio/StudioEngine';
import { renderBlittedFrame } from './motionBlur';

const H264_PROFILES = ['avc1.64002a', 'avc1.640028', 'avc1.4d4028', 'avc1.42e01f'];

export function isWebCodecsMp4Supported(): boolean {
  return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
}

async function resolveSupportedH264Codec(
  width: number,
  height: number,
  bitrate: number,
  fps: number
): Promise<string | null> {
  if (!isWebCodecsMp4Supported()) return null;
  for (const codec of H264_PROFILES) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (check.supported) return codec;
    } catch {
      // try next profile
    }
  }
  return null;
}

export async function exportMp4Video(
  engine: StudioEngine,
  options: {
    aspectRatio: AspectRatioId;
    resolution: ResolutionTier;
    fps: 24 | 30 | 60;
    bitrateMbps: 8 | 16 | 24;
    motionBlur: boolean;
    signal?: AbortSignal;
    onProgress?: (progress: ExportProgress) => void;
  }
): Promise<ExportResult> {
  const { width, height } = getExportDimensions(options.aspectRatio, options.resolution);
  const bitrate = options.bitrateMbps * 1_000_000;
  const codec = await resolveSupportedH264Codec(width, height, bitrate, options.fps);
  if (!codec) {
    throw new Error('WebCodecs H.264 encoder is unavailable in this browser. Use WebM instead.');
  }

  const durationSec = engine.getDurationSec();
  const totalFrames = Math.max(2, Math.round(durationSec * options.fps));
  const frameDurationUs = Math.round(1_000_000 / options.fps);
  const frameDeltaNorm = 1 / Math.max(1, totalFrames - 1);

  const blitCanvas = document.createElement('canvas');
  blitCanvas.width = width;
  blitCanvas.height = height;
  const blitCtx = blitCanvas.getContext('2d');
  if (!blitCtx) {
    throw new Error('Failed to create 2D blit canvas for MP4 export.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure({
    codec,
    width,
    height,
    bitrate,
    framerate: options.fps,
    latencyMode: 'quality',
  });

  options.onProgress?.({
    phase: 'preparing',
    progress: 0,
    currentFrame: 0,
    totalFrames,
  });

  engine.beginOfflineCapture(width, height, false);
  try {
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (options.signal?.aborted) {
        throw new Error('Export cancelled.');
      }
      if (encodeError) {
        throw encodeError;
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

      // Backpressure guard so hardware encoder queue doesn't overflow
      while (encoder.encodeQueueSize > 8) {
        await new Promise((r) => window.setTimeout(r, 8));
      }

      const frame = new VideoFrame(blitCanvas, {
        timestamp: frameIdx * frameDurationUs,
        duration: frameDurationUs,
      });
      try {
        encoder.encode(frame, { keyFrame: frameIdx % options.fps === 0 });
      } finally {
        frame.close();
      }

      options.onProgress?.({
        phase: 'rendering',
        progress: ((frameIdx + 1) / totalFrames) * 0.9,
        currentFrame: frameIdx + 1,
        totalFrames,
      });

      if (frameIdx % 4 === 0) {
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }

    options.onProgress?.({
      phase: 'encoding',
      progress: 0.96,
      currentFrame: totalFrames,
      totalFrames,
    });

    await encoder.flush();
    if (encodeError) throw encodeError;
    muxer.finalize();

    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    options.onProgress?.({
      phase: 'done',
      progress: 1,
      currentFrame: totalFrames,
      totalFrames,
    });

    return {
      blob,
      filename: `mockstage-${options.fps}fps-${Date.now()}.mp4`,
      mimeType: 'video/mp4',
      width,
      height,
    };
  } finally {
    if (encoder.state !== 'closed') {
      encoder.close();
    }
    engine.endOfflineCapture();
  }
}
