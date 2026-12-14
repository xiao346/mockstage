import { StudioEngine } from '../studio/StudioEngine';

export async function renderBlittedFrame(
  engine: StudioEngine,
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  normalizedTime: number,
  frameDeltaNorm: number,
  motionBlur: boolean
): Promise<void> {
  targetCtx.imageSmoothingEnabled = true;
  targetCtx.imageSmoothingQuality = 'high';

  if (!motionBlur) {
    await engine.renderAtNormalizedTime(normalizedTime);
    targetCtx.clearRect(0, 0, width, height);
    targetCtx.drawImage(engine.canvas, 0, 0, width, height);
    return;
  }

  const subSamples = 4;
  const shutterSpan = frameDeltaNorm * 0.65;
  targetCtx.clearRect(0, 0, width, height);

  for (let s = 0; s < subSamples; s++) {
    const offset = ((s + 0.5) / subSamples - 0.5) * shutterSpan;
    const sampleT = Math.max(0, Math.min(1, normalizedTime + offset));
    await engine.renderAtNormalizedTime(sampleT);
    targetCtx.globalAlpha = 1 / (s + 1);
    targetCtx.drawImage(engine.canvas, 0, 0, width, height);
  }
  targetCtx.globalAlpha = 1;
}
