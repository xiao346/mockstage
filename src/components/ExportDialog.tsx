import { useEffect, useRef, useState } from 'react';
import { Download, Film, Image as ImageIcon, Sparkles, X } from 'lucide-react';
import { StudioCopy } from '../i18n/copy';
import { StudioEngine } from '../studio/StudioEngine';
import {
  AspectRatioId,
  BackgroundStyleId,
  ExportProgress,
  ExportResult,
  ResolutionTier,
  getExportDimensions,
} from '../studio/schema';

interface ExportDialogProps {
  open: boolean;
  copy: StudioCopy;
  engine: StudioEngine | null;
  aspectRatio: AspectRatioId;
  background: BackgroundStyleId;
  currentNormalizedTime: number;
  onClose: () => void;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
}

type ExportCardId = 'video' | 'png' | 'gif';
type VideoContainer = 'mp4' | 'webm';

export function ExportDialog({
  open,
  copy,
  engine,
  aspectRatio,
  background,
  currentNormalizedTime,
  onClose,
  onSuccessToast,
  onErrorToast,
}: ExportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const webCodecsSupported =
    typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

  const [card, setCard] = useState<ExportCardId>('video');
  const [videoContainer, setVideoContainer] = useState<VideoContainer>(
    webCodecsSupported && background !== 'transparent' ? 'mp4' : 'webm'
  );
  const [resolution, setResolution] = useState<ResolutionTier>('1080p');
  const [videoFps, setVideoFps] = useState<24 | 30 | 60>(60);
  const [bitrateMbps, setBitrateMbps] = useState<8 | 16 | 24>(16);
  const [gifWidth, setGifWidth] = useState<480 | 640 | 800>(640);
  const [gifFps, setGifFps] = useState<15 | 24>(15);
  const [transparent, setTransparent] = useState(background === 'transparent');
  const [motionBlur, setMotionBlur] = useState(false);
  const [posterTime, setPosterTime] = useState(currentNormalizedTime);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  useEffect(() => {
    const isAlpha = background === 'transparent';
    setTransparent(isAlpha);
    if (isAlpha) {
      setVideoContainer('webm');
    }
  }, [background]);

  useEffect(() => {
    if (open) {
      setPosterTime(currentNormalizedTime);
      setResult(null);
      setProgress(null);
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
        setDownloadUrl(null);
      }
    }
  }, [open, currentNormalizedTime]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for light-dismiss (<dialog closedby="any">)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !isExporting) {
        dialog.close();
      }
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [isExporting]);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const effectiveVideoContainer: VideoContainer = transparent ? 'webm' : videoContainer;

  const previewDim =
    card === 'gif'
      ? getExportDimensions(aspectRatio, gifWidth)
      : getExportDimensions(aspectRatio, card === 'png' && resolution === '4k' ? '4k' : resolution);

  const handleStartExport = async () => {
    if (!engine || isExporting) return;

    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    setResult(null);
    setIsExporting(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let out: ExportResult;
      if (card === 'png') {
        const { exportPngPoster } = await import('../export/pngExporter');
        out = await exportPngPoster(engine, {
          aspectRatio,
          resolution,
          transparent,
          normalizedTime: posterTime,
          onProgress: setProgress,
        });
      } else if (card === 'gif') {
        const { exportLoopingGif } = await import('../export/gifExporter');
        out = await exportLoopingGif(engine, {
          aspectRatio,
          width: gifWidth,
          fps: gifFps,
          transparent,
          motionBlur,
          signal: controller.signal,
          onProgress: setProgress,
        });
      } else if (effectiveVideoContainer === 'mp4') {
        const { exportMp4Video } = await import('../export/mp4Exporter');
        out = await exportMp4Video(engine, {
          aspectRatio,
          resolution: resolution === '4k' ? '2k' : resolution,
          fps: videoFps,
          bitrateMbps,
          motionBlur,
          signal: controller.signal,
          onProgress: setProgress,
        });
      } else {
        const { exportWebmVideo } = await import('../export/videoExporter');
        out = await exportWebmVideo(engine, {
          aspectRatio,
          resolution: resolution === '4k' ? '2k' : resolution,
          fps: videoFps,
          bitrateMbps,
          transparent,
          motionBlur,
          signal: controller.signal,
          onProgress: setProgress,
        });
      }

      const url = URL.createObjectURL(out.blob);
      setResult(out);
      setDownloadUrl(url);
      onSuccessToast(copy.toasts.exportDone);
    } catch (err) {
      const msg = err instanceof Error ? err.message : copy.toasts.exportFailed;
      if (!controller.signal.aborted) {
        onErrorToast(`${copy.toasts.exportFailed}: ${msg}`);
      }
      setProgress(null);
    } finally {
      abortRef.current = null;
      setIsExporting(false);
    }
  };

  const handleCancel = () => {
    if (isExporting && abortRef.current) {
      abortRef.current.abort();
      return;
    }
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby={isExporting ? 'none' : 'any'}
      aria-labelledby="export-dialog-title"
      onCancel={(e) => {
        if (isExporting) {
          e.preventDefault();
        }
      }}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      className="w-full"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h1
            id="export-dialog-title"
            className="font-bold"
            style={{ fontSize: 'var(--text-lg)', color: 'var(--text-primary)' }}
          >
            {copy.exportDialogTitle}
          </h1>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => dialogRef.current?.close()}
            aria-label={copy.exportClose}
            className="ui-transition p-1.5 rounded-lg border cursor-pointer disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* 3-way format selector */}
        <div role="radiogroup" aria-label="Export format" className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'video', icon: Film },
              { id: 'png', icon: ImageIcon },
              { id: 'gif', icon: Sparkles },
            ] as { id: ExportCardId; icon: typeof Film }[]
          ).map(({ id, icon: Icon }) => {
            const active = card === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={isExporting}
                onClick={() => {
                  setCard(id);
                  if (id === 'png') setResolution('4k');
                  else if (resolution === '4k') setResolution('1080p');
                }}
                className="ui-transition flex flex-col items-start gap-1 p-3 rounded-xl border text-left cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Icon size={16} aria-hidden="true" />
                <span className="font-semibold" style={{ fontSize: 'var(--text-sm)' }}>
                  {copy.exportCards[id].label}
                </span>
              </button>
            );
          })}
        </div>

        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          {card === 'video'
            ? effectiveVideoContainer === 'mp4'
              ? copy.exportCards.video.noteMp4
              : copy.exportCards.video.noteWebm
            : copy.exportCards[card].note}{' '}
          <span className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
            ({previewDim.width}×{previewDim.height})
          </span>
        </p>

        {/* Format-specific options */}
        <div className="grid grid-cols-2 gap-3">
          {card === 'video' && (
            <label className="flex flex-col gap-1">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.videoContainerLabel}
              </span>
              <select
                value={effectiveVideoContainer}
                disabled={isExporting || transparent}
                onChange={(e) => setVideoContainer(e.target.value as VideoContainer)}
                className="px-2.5 py-1.5 rounded-lg border cursor-pointer disabled:opacity-60"
                style={{
                  fontSize: 'var(--text-sm)',
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {webCodecsSupported && <option value="mp4">{copy.mp4Label}</option>}
                <option value="webm">{copy.webmLabel}</option>
              </select>
            </label>
          )}

          {card !== 'gif' && (
            <label className="flex flex-col gap-1">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.resolutionLabel}
              </span>
              <select
                value={resolution}
                disabled={isExporting}
                onChange={(e) => setResolution(e.target.value as ResolutionTier)}
                className="px-2.5 py-1.5 rounded-lg border cursor-pointer"
                style={{
                  fontSize: 'var(--text-sm)',
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="1080p">1080p</option>
                <option value="2k">2K QHD</option>
                {card === 'png' && <option value="4k">4K UHD</option>}
              </select>
            </label>
          )}

          {card === 'video' && (
            <>
              <label className="flex flex-col gap-1">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.frameRateLabel}
                </span>
                <select
                  value={videoFps}
                  disabled={isExporting}
                  onChange={(e) => setVideoFps(Number(e.target.value) as 24 | 30 | 60)}
                  className="px-2.5 py-1.5 rounded-lg border font-mono-num cursor-pointer"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value={60}>60 fps</option>
                  <option value={30}>30 fps</option>
                  <option value={24}>24 fps</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.bitrateLabel}
                </span>
                <select
                  value={bitrateMbps}
                  disabled={isExporting}
                  onChange={(e) => setBitrateMbps(Number(e.target.value) as 8 | 16 | 24)}
                  className="px-2.5 py-1.5 rounded-lg border font-mono-num cursor-pointer"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value={8}>8 Mbps</option>
                  <option value={16}>16 Mbps</option>
                  <option value={24}>24 Mbps</option>
                </select>
              </label>
            </>
          )}

          {card === 'gif' && (
            <>
              <label className="flex flex-col gap-1">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.gifWidthLabel}
                </span>
                <select
                  value={gifWidth}
                  disabled={isExporting}
                  onChange={(e) => setGifWidth(Number(e.target.value) as 480 | 640 | 800)}
                  className="px-2.5 py-1.5 rounded-lg border font-mono-num cursor-pointer"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value={480}>480 px</option>
                  <option value={640}>640 px</option>
                  <option value={800}>800 px</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.frameRateLabel}
                </span>
                <select
                  value={gifFps}
                  disabled={isExporting}
                  onChange={(e) => setGifFps(Number(e.target.value) as 15 | 24)}
                  className="px-2.5 py-1.5 rounded-lg border font-mono-num cursor-pointer"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value={15}>15 fps</option>
                  <option value={24}>24 fps</option>
                </select>
              </label>
            </>
          )}

          {card === 'png' && (
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.posterTimeLabel}
                </span>
                <span className="font-mono-num" style={{ fontSize: 'var(--text-sm)' }}>
                  {Math.round(posterTime * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                disabled={isExporting}
                value={posterTime}
                onChange={(e) => setPosterTime(Number(e.target.value))}
              />
            </label>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
              {copy.transparentBgLabel}
            </span>
            <input
              type="checkbox"
              disabled={isExporting}
              checked={transparent}
              onChange={(e) => setTransparent(e.target.checked)}
              className="w-4 h-4 cursor-pointer"
            />
          </label>

          {card === 'video' && transparent && (
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {copy.alphaWebmNote}
            </p>
          )}

          {card !== 'png' && (
            <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
                {copy.motionBlurLabel}
              </span>
              <input
                type="checkbox"
                disabled={isExporting}
                checked={motionBlur}
                onChange={(e) => setMotionBlur(e.target.checked)}
                className="w-4 h-4 cursor-pointer"
              />
            </label>
          )}
        </div>

        {progress && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.exportPhases[progress.phase]}
              </span>
              <span className="font-mono-num" style={{ fontSize: 'var(--text-sm)' }}>
                {progress.currentFrame}/{progress.totalFrames} ({Math.round(progress.progress * 100)}%)
              </span>
            </div>
            <progress className="studio-progress" max={100} value={Math.round(progress.progress * 100)} />
          </div>
        )}

        <div
          className="flex items-center justify-end gap-2 pt-2 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {result && downloadUrl && (
            <a
              href={downloadUrl}
              download={result.filename}
              className="ui-transition mr-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-strong)',
                color: 'var(--success)',
              }}
            >
              <Download size={14} aria-hidden="true" />
              <span>
                {copy.downloadFile} ({(result.blob.size / 1024).toFixed(0)} KB)
              </span>
            </a>
          )}

          <button
            type="button"
            onClick={handleCancel}
            className="ui-transition px-3.5 py-2 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {copy.cancelExport}
          </button>

          <button
            type="button"
            autoFocus
            disabled={isExporting}
            onClick={handleStartExport}
            className="ui-transition flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            <Download size={14} aria-hidden="true" />
            <span>{copy.startExport}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
