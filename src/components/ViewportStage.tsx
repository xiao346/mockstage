import { DragEvent, RefObject, useEffect, useRef, useState } from 'react';
import { Circle, RotateCcw, Square, Upload } from 'lucide-react';
import { StudioCopy } from '../i18n/copy';
import { AspectRatioId, BackgroundStyleId, getAspectDimensions } from '../studio/schema';

interface ViewportStageProps {
  copy: StudioCopy;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  aspectRatio: AspectRatioId;
  background: BackgroundStyleId;
  manualCameraActive: boolean;
  isCustomMode: boolean;
  isMotionRecording: boolean;
  autoKeyEnabled: boolean;
  durationSec: number;
  isRecording: boolean;
  recordingSeconds: number;
  onResetCamera: () => void;
  onToggleMotionRecord: () => void;
  onToggleAutoKey: () => void;
  onDropMediaFile: (file: File) => void;
  onResizeStage: (width: number, height: number) => void;
}

export function ViewportStage({
  copy,
  canvasRef,
  aspectRatio,
  background,
  manualCameraActive,
  isCustomMode,
  isMotionRecording,
  autoKeyEnabled,
  durationSec,
  isRecording,
  recordingSeconds,
  onResetCamera,
  onToggleMotionRecord,
  onToggleAutoKey,
  onDropMediaFile,
  onResizeStage,
}: ViewportStageProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const [frameSize, setFrameSize] = useState({ width: 960, height: 540 });
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    const computeSize = () => {
      const rect = outer.getBoundingClientRect();
      const pad = 24;
      const availW = Math.max(240, rect.width - pad);
      const availH = Math.max(200, rect.height - pad);
      const { w, h } = getAspectDimensions(aspectRatio);
      const targetRatio = w / h;

      let width = availW;
      let height = width / targetRatio;
      if (height > availH) {
        height = availH;
        width = height * targetRatio;
      }

      const roundedW = Math.max(200, Math.floor(width));
      const roundedH = Math.max(180, Math.floor(height));
      setFrameSize({ width: roundedW, height: roundedH });
      onResizeStage(roundedW, roundedH);
    };

    computeSize();
    const ro = new ResizeObserver(computeSize);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [aspectRatio, onResizeStage]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onDropMediaFile(file);
    }
  };

  return (
    <main
      ref={outerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex items-center justify-center w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Aspect-locked 3D stage frame */}
      <div
        className={`relative rounded-xl overflow-hidden border ${
          background === 'transparent' ? 'alpha-checker' : ''
        }`}
        style={{
          width: `${frameSize.width}px`,
          height: `${frameSize.height}px`,
          borderColor: 'var(--border-subtle)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.42)',
        }}
      >
        <canvas
          ref={canvasRef}
          className="block w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Custom camera motion recorder & auto-key stage controls */}
        {(isCustomMode || isMotionRecording) && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[92%]">
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-xl border shadow-lg"
              style={{
                backgroundColor: 'rgba(18, 20, 26, 0.88)',
                borderColor: isMotionRecording
                  ? 'var(--danger)'
                  : 'rgba(243, 245, 248, 0.18)',
                backdropFilter: 'blur(10px)',
              }}
            >
              <button
                type="button"
                onClick={onToggleMotionRecord}
                className="ui-transition flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  fontSize: 'var(--text-sm)',
                  backgroundColor: isMotionRecording ? 'var(--danger)' : 'var(--accent)',
                  color: isMotionRecording ? '#ffffff' : 'var(--accent-text)',
                }}
              >
                {isMotionRecording ? (
                  <Square size={12} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Circle size={12} fill="currentColor" aria-hidden="true" />
                )}
                <span>
                  {isMotionRecording
                    ? copy.stopCameraMove
                    : `${copy.recordCameraMove} (${durationSec}s)`}
                </span>
              </button>

              {!isMotionRecording && (
                <button
                  type="button"
                  aria-pressed={autoKeyEnabled}
                  onClick={onToggleAutoKey}
                  className="ui-transition flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium cursor-pointer whitespace-nowrap"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: autoKeyEnabled
                      ? 'var(--accent-soft)'
                      : 'rgba(255, 255, 255, 0.06)',
                    borderColor: autoKeyEnabled
                      ? 'var(--accent)'
                      : 'rgba(243, 245, 248, 0.16)',
                    color: '#f3f5f8',
                  }}
                >
                  <span>{copy.autoKeyLabel}</span>
                </button>
              )}
            </div>

            <p
              className="px-2.5 py-0.5 rounded-md text-center whitespace-nowrap overflow-hidden text-ellipsis max-w-full pointer-events-none"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: 'rgba(12, 14, 20, 0.72)',
                color: isMotionRecording ? '#ffd5d9' : 'rgba(243, 245, 248, 0.85)',
              }}
            >
              {isMotionRecording ? copy.recordingCameraHint : copy.customStageHint}
            </p>
          </div>
        )}

        {/* Manual orbit reset control (shown outside auto-key custom editing) */}
        {manualCameraActive && !isMotionRecording && !(isCustomMode && autoKeyEnabled) && (
          <button
            type="button"
            onClick={onResetCamera}
            className="ui-transition absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'rgba(18, 20, 26, 0.86)',
              borderColor: 'rgba(243, 245, 248, 0.18)',
              color: '#f3f5f8',
              backdropFilter: 'blur(8px)',
            }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{copy.resetCamera}</span>
          </button>
        )}

        {/* Active screen capture strip */}
        {isRecording && (
          <div
            className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg border font-medium"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'rgba(28, 12, 16, 0.88)',
              borderColor: 'var(--danger)',
              color: '#ffd5d9',
            }}
          >
            <span>
              {copy.recordingActive} · <span className="font-mono-num">{recordingSeconds}s</span>
            </span>
          </div>
        )}

        {/* Drag-and-drop overlay */}
        {isDragOver && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl"
            style={{
              backgroundColor: 'rgba(10, 14, 24, 0.82)',
              borderColor: 'var(--accent)',
              color: '#f3f5f8',
            }}
          >
            <Upload size={28} aria-hidden="true" />
            <p className="font-semibold" style={{ fontSize: 'var(--text-lg)' }}>
              {copy.dropActive}
            </p>
          </div>
        )}
      </div>

      {/* Subtle bottom-left drag hint */}
      <p
        className="hidden xl:block absolute bottom-2 left-4 pointer-events-none"
        style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
      >
        {copy.dropHint}
      </p>
    </main>
  );
}
