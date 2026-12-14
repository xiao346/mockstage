import { useEffect, useRef } from 'react';
import {
  Camera,
  Pause,
  Play,
  Plus,
  Redo2,
  Repeat,
  SkipBack,
  Trash2,
  Undo2,
} from 'lucide-react';
import { StudioCopy } from '../i18n/copy';
import { EasingType, Keyframe } from '../studio/schema';

interface TimelineBarProps {
  copy: StudioCopy;
  isPlaying: boolean;
  loop: boolean;
  durationSec: number;
  normalizedTime: number;
  subscribeTime?: (listener: (t: number) => void) => () => void;
  keyframes: Keyframe[];
  selectedKeyframeId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onJumpStart: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onScrub: (t: number) => void;
  onDurationChange: (sec: number) => void;
  onSelectKeyframe: (id: string) => void;
  onMoveKeyframe: (id: string, time: number) => void;
  onEasingChange: (id: string, easing: EasingType) => void;
  onAddKeyframe: () => void;
  onUpdateKeyframeCamera: () => void;
  onDeleteKeyframe: () => void;
}

const EASING_OPTIONS: EasingType[] = [
  'expoOut',
  'cinemaGlide',
  'speedRamp',
  'easeOutCubic',
  'easeInOutQuint',
  'spring',
  'linear',
];
const DURATION_OPTIONS = [2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 12];

function getDurationChoices(current: number): number[] {
  if (DURATION_OPTIONS.some((v) => Math.abs(v - current) < 0.01)) {
    return DURATION_OPTIONS;
  }
  return [...DURATION_OPTIONS, Number(current.toFixed(1))].sort((a, b) => a - b);
}

export function TimelineBar({
  copy,
  isPlaying,
  loop,
  durationSec,
  normalizedTime,
  subscribeTime,
  keyframes,
  selectedKeyframeId,
  canUndo,
  canRedo,
  onTogglePlay,
  onToggleLoop,
  onJumpStart,
  onUndo,
  onRedo,
  onScrub,
  onDurationChange,
  onSelectKeyframe,
  onMoveKeyframe,
  onEasingChange,
  onAddKeyframe,
  onUpdateKeyframeCamera,
  onDeleteKeyframe,
}: TimelineBarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const timeDisplayRef = useRef<HTMLSpanElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const applyTimeToDom = (t: number) => {
      const pct = `${(t * 100).toFixed(3)}%`;
      if (progressFillRef.current) {
        progressFillRef.current.style.width = pct;
      }
      if (playheadRef.current) {
        playheadRef.current.style.left = pct;
      }
      if (timeDisplayRef.current) {
        timeDisplayRef.current.textContent = `${(t * durationSec).toFixed(2)}s / ${durationSec.toFixed(1)}s`;
      }
    };

    applyTimeToDom(normalizedTime);
    if (!subscribeTime) return undefined;
    return subscribeTime(applyTimeToDom);
  }, [durationSec, normalizedTime, subscribeTime]);

  const selectedKf =
    keyframes.find((k) => k.id === selectedKeyframeId) ?? keyframes[keyframes.length - 1] ?? null;

  const clientXToTime = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).dataset.kfId) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    onScrub(clientXToTime(e.clientX));
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    onScrub(clientXToTime(e.clientX));
  };

  const currentSec = (normalizedTime * durationSec).toFixed(2);
  const totalSecStr = durationSec.toFixed(1);

  return (
    <section
      aria-label="Keyframe timeline"
      className="flex flex-col gap-2 px-3.5 py-2.5 border-t shrink-0"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Top transport and keyframe controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onJumpStart}
            aria-label={copy.jumpStart}
            title={copy.jumpStart}
            className="ui-transition p-1.5 rounded-lg border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <SkipBack size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? copy.pause : copy.play}
            title={isPlaying ? copy.pause : copy.play}
            className="ui-transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span>{isPlaying ? copy.pause : copy.play}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loop}
            className="ui-transition flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: loop ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              borderColor: loop ? 'var(--accent)' : 'var(--border-subtle)',
              color: loop ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <Repeat size={14} aria-hidden="true" />
            <span>{copy.loop}</span>
          </button>

          <span
            ref={timeDisplayRef}
            className="font-mono-num ml-1.5"
            style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
          >
            {currentSec}s / {totalSecStr}s
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label={copy.undo}
            title={copy.undo}
            className="ui-transition p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Undo2 size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label={copy.redo}
            title={copy.redo}
            className="ui-transition p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Redo2 size={14} aria-hidden="true" />
          </button>

          <label className="flex items-center gap-1.5 ml-1">
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {copy.durationLabel}
            </span>
            <select
              value={durationSec}
              onChange={(e) => onDurationChange(Number(e.target.value))}
              className="px-2 py-1 rounded-md border font-mono-num cursor-pointer"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {getDurationChoices(durationSec).map((sec) => (
                <option key={sec} value={sec}>
                  {sec}s
                </option>
              ))}
            </select>
          </label>

          {selectedKf && (
            <label className="flex items-center gap-1.5">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.easingLabel}
              </span>
              <select
                value={selectedKf.easing}
                onChange={(e) => onEasingChange(selectedKf.id, e.target.value as EasingType)}
                className="px-2 py-1 rounded-md border cursor-pointer"
                style={{
                  fontSize: 'var(--text-sm)',
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {EASING_OPTIONS.map((ease) => (
                  <option key={ease} value={ease}>
                    {copy.easings[ease]}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={onAddKeyframe}
            className="ui-transition flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Plus size={14} aria-hidden="true" />
            <span>{copy.addKeyframe}</span>
          </button>

          <button
            type="button"
            onClick={onUpdateKeyframeCamera}
            className="ui-transition flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Camera size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{copy.updateKeyframe}</span>
          </button>

          <button
            type="button"
            onClick={onDeleteKeyframe}
            disabled={keyframes.length <= 2 || !selectedKeyframeId}
            aria-label={copy.deleteKeyframe}
            title={copy.deleteKeyframe}
            className="ui-transition flex items-center gap-1 px-2 py-1 rounded-lg border font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrubbing track & draggable quaternion keyframes */}
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        className="relative h-9 rounded-lg border flex items-center cursor-pointer select-none touch-none"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="absolute inset-x-3 flex justify-between pointer-events-none">
          {[0, 0.25, 0.5, 0.75, 1].map((mark) => (
            <span
              key={mark}
              className="w-px h-2.5"
              style={{ backgroundColor: 'var(--border-strong)' }}
            />
          ))}
        </div>

        <div
          ref={progressFillRef}
          className="absolute left-0 top-0 bottom-0 rounded-l-lg pointer-events-none"
          style={{
            width: `${normalizedTime * 100}%`,
            backgroundColor: 'var(--accent-soft)',
          }}
        />

        {keyframes.map((kf) => {
          const selected = kf.id === selectedKeyframeId;
          return (
            <button
              key={kf.id}
              type="button"
              data-kf-id={kf.id}
              aria-label={`Keyframe at ${(kf.time * durationSec).toFixed(2)}s`}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                onSelectKeyframe(kf.id);
                onScrub(kf.time);
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const nextT = clientXToTime(e.clientX);
                onMoveKeyframe(kf.id, nextT);
                onScrub(nextT);
              }}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 rounded-xs border cursor-ew-resize"
              style={{
                left: `${kf.time * 100}%`,
                backgroundColor: selected ? 'var(--accent)' : 'var(--bg-panel)',
                borderColor: selected ? 'var(--text-primary)' : 'var(--border-strong)',
                zIndex: selected ? 20 : 10,
              }}
            />
          );
        })}

        <div
          ref={playheadRef}
          className="absolute top-0 bottom-0 w-0.5 pointer-events-none"
          style={{
            left: `${normalizedTime * 100}%`,
            backgroundColor: 'var(--accent)',
            zIndex: 30,
          }}
        />
      </div>
    </section>
  );
}
