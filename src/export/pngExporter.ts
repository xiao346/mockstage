import { AspectRatioId, ExportProgress, ExportResult, ResolutionTier, getExportDimensions } from '../studio/schema';
import { StudioEngine } from '../studio/StudioEngine';

export async function exportPngPoster(
  engine: StudioEngine,
  options: {
    aspectRatio: AspectRatioId;
    resolution: ResolutionTier;
    transparent: boolean;
    normalizedTime: number;
    onProgress?: (progress: ExportProgress) => void;
  }
): Promise<ExportResult> {
  const { width, height } = getExportDimensions(options.aspectRatio, options.resolution);

  options.onProgress?.({
    phase: 'rendering',
    progress: 0.25,
    currentFrame: 0,
    totalFrames: 1,
  });

  engine.beginOfflineCapture(width, height, options.transparent, false);
  try {
    await engine.renderAtNormalizedTime(options.normalizedTime);

    const blob = await new Promise<Blob>((resolve, reject) => {
      engine.canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Canvas toBlob returned null for PNG poster.'));
        },
        'image/png',
        1.0
      );
    });

    options.onProgress?.({
      phase: 'done',
      progress: 1,
      currentFrame: 1,
      totalFrames: 1,
    });

    return {
      blob,
      filename: `mockstage-${options.resolution}-${Date.now()}.png`,
      mimeType: 'image/png',
      width,
      height,
    };
  } finally {
    engine.endOfflineCapture();
  }
}
