import { useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import { ASPECT_OPTIONS, StudioCopy } from '../i18n/copy';
import {
  AntiAliasMode,
  AspectRatioId,
  BackdropTextSettings,
  BackgroundStyleId,
  DeviceType,
  Keyframe,
  LightingSettings,
  MediaSlotInfo,
  RimTone,
  TextureFitMode,
} from '../studio/schema';

interface InspectorPanelProps {
  copy: StudioCopy;
  device: DeviceType;
  aspectRatio: AspectRatioId;
  aaMode: AntiAliasMode;
  fitMode: TextureFitMode;
  background: BackgroundStyleId;
  lighting: LightingSettings;
  backdropText: BackdropTextSettings;
  primaryMedia: MediaSlotInfo | null;
  secondaryMedia: MediaSlotInfo | null;
  selectedKeyframe: Keyframe | null;
  onAspectChange: (aspect: AspectRatioId) => void;
  onAaModeChange: (mode: AntiAliasMode) => void;
  onFitModeChange: (mode: TextureFitMode) => void;
  onUploadMedia: (slot: 'primary' | 'secondary', file: File) => void;
  onResetSample: (slot: 'primary' | 'secondary') => void;
  onTrimVideo: (startSec: number, endSec: number) => void;
  onUpdatePose: (patch: Partial<Keyframe>) => void;
  onBackgroundChange: (bg: BackgroundStyleId) => void;
  onLightingChange: (next: LightingSettings) => void;
  onBackdropTextChange: (next: BackdropTextSettings) => void;
}

type InspectorTab = 'screen' | 'pose' | 'studio' | 'backdrop';

const FIT_OPTIONS: TextureFitMode[] = ['fill', 'contain', 'smart-fill'];
const RIM_OPTIONS: RimTone[] = ['cool', 'warm', 'neutral', 'violet'];
const BG_OPTIONS: { id: BackgroundStyleId; preview: string }[] = [
  { id: 'obsidian-glow', preview: 'linear-gradient(135deg, #0a0c11, #1e2d4a)' },
  { id: 'studio-slate', preview: 'linear-gradient(135deg, #161a22, #323b4e)' },
  { id: 'midnight-indigo', preview: 'linear-gradient(135deg, #090d1a, #243770)' },
  { id: 'arctic-silver', preview: 'linear-gradient(135deg, #d7dce6, #eef1f6)' },
  { id: 'warm-ivory', preview: 'linear-gradient(135deg, #dcd6cd, #f4efe8)' },
  { id: 'cobalt-dusk', preview: 'linear-gradient(135deg, #0e1320, #234678)' },
  { id: 'transparent', preview: '' },
];

export function InspectorPanel({
  copy,
  device,
  aspectRatio,
  aaMode,
  fitMode,
  background,
  lighting,
  backdropText,
  primaryMedia,
  secondaryMedia,
  selectedKeyframe,
  onAspectChange,
  onAaModeChange,
  onFitModeChange,
  onUploadMedia,
  onResetSample,
  onTrimVideo,
  onUpdatePose,
  onBackgroundChange,
  onLightingChange,
  onBackdropTextChange,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('screen');
  const primaryInputRef = useRef<HTMLInputElement>(null);
  const secondaryInputRef = useRef<HTMLInputElement>(null);

  return (
    <aside
      className="flex flex-col h-full border-l overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Inspector 4-tab bar */}
      <div
        role="tablist"
        aria-label="Inspector sections"
        className="grid grid-cols-4 border-b shrink-0 p-1 gap-1"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {(['screen', 'pose', 'studio', 'backdrop'] as InspectorTab[]).map((t) => {
          const active = tab === t;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t)}
              className="ui-transition py-1.5 px-1.5 rounded-md font-semibold cursor-pointer"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: active ? 'var(--bg-panel)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {copy.inspectorTabs[t]}
            </button>
          );
        })}
      </div>

      {/* Inspector body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-3.5 flex flex-col gap-5">
        {tab === 'screen' && (
          <>
            <section className="flex flex-col gap-2.5">
              <h2
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.primaryScreenLabel}
              </h2>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {primaryMedia
                  ? `${primaryMedia.name} (${primaryMedia.width}×${primaryMedia.height})`
                  : copy.sampleActive}
              </p>

              <input
                ref={primaryInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadMedia('primary', f);
                  e.target.value = '';
                }}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => primaryInputRef.current?.click()}
                  className="ui-transition flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Upload size={14} aria-hidden="true" />
                  <span>{copy.replaceFile}</span>
                </button>
                {primaryMedia && (
                  <button
                    type="button"
                    onClick={() => onResetSample('primary')}
                    aria-label={copy.resetSample}
                    title={copy.resetSample}
                    className="ui-transition p-1.5 rounded-lg border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.pasteShortcutHint}
              </p>
            </section>

            {/* Video clip trim controls */}
            {primaryMedia?.kind === 'video' && (primaryMedia.durationSec ?? 0) > 0.5 && (
              <section
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <h2
                  className="font-semibold"
                  style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
                >
                  {copy.trimHeading}
                </h2>
                <SliderField
                  label={copy.trimStartLabel}
                  valueText={`${(primaryMedia.trimStartSec ?? 0).toFixed(1)}s`}
                  min={0}
                  max={Math.max(0, (primaryMedia.durationSec ?? 5) - 0.4)}
                  step={0.1}
                  value={primaryMedia.trimStartSec ?? 0}
                  onChange={(start) =>
                    onTrimVideo(start, primaryMedia.trimEndSec ?? (primaryMedia.durationSec ?? 5))
                  }
                />
                <SliderField
                  label={copy.trimEndLabel}
                  valueText={`${(primaryMedia.trimEndSec ?? (primaryMedia.durationSec ?? 5)).toFixed(1)}s`}
                  min={0.4}
                  max={primaryMedia.durationSec ?? 5}
                  step={0.1}
                  value={primaryMedia.trimEndSec ?? (primaryMedia.durationSec ?? 5)}
                  onChange={(end) => onTrimVideo(primaryMedia.trimStartSec ?? 0, end)}
                />
              </section>
            )}

            {device === 'duo' && (
              <section
                className="flex flex-col gap-2.5 pt-3 border-t"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <h2
                  className="font-semibold"
                  style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
                >
                  {copy.secondaryScreenLabel}
                </h2>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {secondaryMedia
                    ? `${secondaryMedia.name} (${secondaryMedia.width}×${secondaryMedia.height})`
                    : copy.sampleActive}
                </p>
                <input
                  ref={secondaryInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadMedia('secondary', f);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => secondaryInputRef.current?.click()}
                    className="ui-transition flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer"
                    style={{
                      fontSize: 'var(--text-sm)',
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Upload size={14} aria-hidden="true" />
                    <span>{copy.replaceFile}</span>
                  </button>
                  {secondaryMedia && (
                    <button
                      type="button"
                      onClick={() => onResetSample('secondary')}
                      aria-label={copy.resetSample}
                      title={copy.resetSample}
                      className="ui-transition p-1.5 rounded-lg border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </section>
            )}

            <section
              className="flex flex-col gap-2 pt-3 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.fitModeLabel}
              </span>
              <div
                role="radiogroup"
                aria-label={copy.fitModeLabel}
                className="grid grid-cols-3 gap-1 p-1 rounded-lg border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {FIT_OPTIONS.map((mode) => {
                  const active = fitMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onFitModeChange(mode)}
                      className="ui-transition py-1 px-1.5 rounded-md font-medium cursor-pointer"
                      style={{
                        fontSize: 'var(--text-sm)',
                        backgroundColor: active ? 'var(--bg-panel)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {copy.fitModes[mode]}
                    </button>
                  );
                })}
              </div>
            </section>

            <SliderField
              label={copy.screenBrightnessLabel}
              valueText={`${Math.round(lighting.screenBrightness * 100)}%`}
              min={0.5}
              max={1.4}
              step={0.05}
              value={lighting.screenBrightness}
              onChange={(v) => onLightingChange({ ...lighting, screenBrightness: v })}
            />
          </>
        )}

        {tab === 'pose' && selectedKeyframe && (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.poseHeading}
              </h2>
              <button
                type="button"
                onClick={() =>
                  onUpdatePose({
                    deviceRot: { x: 0, y: 0, z: 0 },
                    devicePos: { x: 0, y: -0.2, z: 0 },
                  })
                }
                className="ui-transition px-2 py-1 rounded-md border font-medium cursor-pointer"
                style={{
                  fontSize: 'var(--text-sm)',
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {copy.poseReset}
              </button>
            </div>

            <SliderField
              label={copy.posePitchLabel}
              valueText={`${Math.round(selectedKeyframe.deviceRot.x)}°`}
              min={-45}
              max={45}
              step={1}
              value={selectedKeyframe.deviceRot.x}
              onChange={(x) =>
                onUpdatePose({ deviceRot: { ...selectedKeyframe.deviceRot, x } })
              }
            />
            <SliderField
              label={copy.poseYawLabel}
              valueText={`${Math.round(selectedKeyframe.deviceRot.y)}°`}
              min={-180}
              max={180}
              step={1}
              value={selectedKeyframe.deviceRot.y}
              onChange={(y) =>
                onUpdatePose({ deviceRot: { ...selectedKeyframe.deviceRot, y } })
              }
            />
            <SliderField
              label={copy.poseRollLabel}
              valueText={`${Math.round(selectedKeyframe.deviceRot.z)}°`}
              min={-45}
              max={45}
              step={1}
              value={selectedKeyframe.deviceRot.z}
              onChange={(z) =>
                onUpdatePose({ deviceRot: { ...selectedKeyframe.deviceRot, z } })
              }
            />

            <div className="pt-3 border-t flex flex-col gap-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <SliderField
                label={copy.posePosXLabel}
                valueText={selectedKeyframe.devicePos.x.toFixed(2)}
                min={-1.8}
                max={1.8}
                step={0.05}
                value={selectedKeyframe.devicePos.x}
                onChange={(x) =>
                  onUpdatePose({ devicePos: { ...selectedKeyframe.devicePos, x } })
                }
              />
              <SliderField
                label={copy.posePosYLabel}
                valueText={selectedKeyframe.devicePos.y.toFixed(2)}
                min={-1.2}
                max={1.2}
                step={0.05}
                value={selectedKeyframe.devicePos.y}
                onChange={(y) =>
                  onUpdatePose({ devicePos: { ...selectedKeyframe.devicePos, y } })
                }
              />
              <SliderField
                label={copy.posePosZLabel}
                valueText={selectedKeyframe.devicePos.z.toFixed(2)}
                min={-1.5}
                max={1.5}
                step={0.05}
                value={selectedKeyframe.devicePos.z}
                onChange={(z) =>
                  onUpdatePose({ devicePos: { ...selectedKeyframe.devicePos, z } })
                }
              />
            </div>

            <div className="pt-3 border-t flex flex-col gap-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <SliderField
                label={copy.poseFovLabel}
                valueText={`${Math.round(selectedKeyframe.fov)}°`}
                min={18}
                max={55}
                step={1}
                value={selectedKeyframe.fov}
                onChange={(fov) => onUpdatePose({ fov })}
              />

              <SliderField
                label={copy.poseCameraRollLabel}
                valueText={`${(selectedKeyframe.cameraRoll ?? 0).toFixed(1)}°`}
                min={-25}
                max={25}
                step={0.5}
                value={selectedKeyframe.cameraRoll ?? 0}
                onChange={(cameraRoll) => onUpdatePose({ cameraRoll })}
              />

              {(device === 'laptop' || device === 'duo') && (
                <SliderField
                  label={copy.lidAngleLabel}
                  valueText={`${Math.round(selectedKeyframe.lidAngle)}°`}
                  min={0}
                  max={135}
                  step={1}
                  value={selectedKeyframe.lidAngle}
                  onChange={(lidAngle) => onUpdatePose({ lidAngle })}
                />
              )}

              {device === 'duo' && (
                <SliderField
                  label={copy.poseSpreadLabel}
                  valueText={`${Math.round(selectedKeyframe.duoSpread * 100)}%`}
                  min={0}
                  max={1}
                  step={0.02}
                  value={selectedKeyframe.duoSpread}
                  onChange={(duoSpread) => onUpdatePose({ duoSpread })}
                />
              )}
            </div>
          </div>
        )}

        {tab === 'studio' && (
          <div className="flex flex-col gap-4">
            <SliderField
              label={copy.keyAzimuthLabel}
              valueText={`${lighting.keyAzimuth}°`}
              min={-160}
              max={160}
              step={1}
              value={lighting.keyAzimuth}
              onChange={(v) => onLightingChange({ ...lighting, keyAzimuth: v })}
            />
            <SliderField
              label={copy.keyElevationLabel}
              valueText={`${lighting.keyElevation}°`}
              min={10}
              max={85}
              step={1}
              value={lighting.keyElevation}
              onChange={(v) => onLightingChange({ ...lighting, keyElevation: v })}
            />
            <SliderField
              label={copy.keyIntensityLabel}
              valueText={lighting.keyIntensity.toFixed(2)}
              min={0.4}
              max={4.0}
              step={0.05}
              value={lighting.keyIntensity}
              onChange={(v) => onLightingChange({ ...lighting, keyIntensity: v })}
            />

            <div className="flex flex-col gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <span
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.rimToneLabel}
              </span>
              <div role="radiogroup" aria-label={copy.rimToneLabel} className="grid grid-cols-2 gap-1.5">
                {RIM_OPTIONS.map((tone) => {
                  const active = lighting.rimTone === tone;
                  return (
                    <button
                      key={tone}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onLightingChange({ ...lighting, rimTone: tone })}
                      className="ui-transition py-1.5 px-2 rounded-lg border font-medium cursor-pointer"
                      style={{
                        fontSize: 'var(--text-sm)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        borderColor: active ? 'var(--accent)' : 'transparent',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {copy.rimTones[tone]}
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderField
              label={copy.rimIntensityLabel}
              valueText={lighting.rimIntensity.toFixed(2)}
              min={0}
              max={3.5}
              step={0.05}
              value={lighting.rimIntensity}
              onChange={(v) => onLightingChange({ ...lighting, rimIntensity: v })}
            />
            <SliderField
              label={copy.softboxReflectionLabel}
              valueText={lighting.envIntensity.toFixed(2)}
              min={0.2}
              max={2.4}
              step={0.05}
              value={lighting.envIntensity}
              onChange={(v) => onLightingChange({ ...lighting, envIntensity: v })}
            />
            <SliderField
              label={copy.shadowOpacityLabel}
              valueText={`${Math.round(lighting.shadowOpacity * 100)}%`}
              min={0}
              max={0.85}
              step={0.02}
              value={lighting.shadowOpacity}
              onChange={(v) => onLightingChange({ ...lighting, shadowOpacity: v })}
            />
            <SliderField
              label={copy.shadowSoftnessLabel}
              valueText={`${Math.round(lighting.shadowSoftness * 100)}%`}
              min={0.1}
              max={1.0}
              step={0.05}
              value={lighting.shadowSoftness}
              onChange={(v) => onLightingChange({ ...lighting, shadowSoftness: v })}
            />

            <div className="flex flex-col gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <span
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.aaQualityLabel}
              </span>
              <div
                role="radiogroup"
                aria-label={copy.aaQualityLabel}
                className="grid grid-cols-2 gap-1 p-1 rounded-lg border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {(['ultra', 'standard'] as AntiAliasMode[]).map((mode) => {
                  const active = aaMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onAaModeChange(mode)}
                      className="ui-transition py-1.5 px-2 rounded-md font-medium cursor-pointer"
                      style={{
                        fontSize: 'var(--text-sm)',
                        backgroundColor: active ? 'var(--bg-panel)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {copy.aaModes[mode]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'backdrop' && (
          <div className="flex flex-col gap-4">
            {/* Mobile-only Aspect Ratio switcher for narrow screens */}
            <section className="sm:hidden flex flex-col gap-2">
              <h2
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.aspectRatioLabel}
              </h2>
              <div
                role="radiogroup"
                aria-label={copy.aspectRatioLabel}
                className="grid grid-cols-4 gap-1 p-1 rounded-lg border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {ASPECT_OPTIONS.map((ratio) => {
                  const active = aspectRatio === ratio;
                  return (
                    <button
                      key={ratio}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onAspectChange(ratio)}
                      className="ui-transition font-mono-num py-1.5 rounded-md font-medium cursor-pointer"
                      style={{
                        fontSize: 'var(--text-sm)',
                        backgroundColor: active ? 'var(--bg-panel)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {ratio}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-2.5">
              <h2
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.stageBackgroundLabel}
              </h2>
              <div
                role="radiogroup"
                aria-label={copy.stageBackgroundLabel}
                className="grid grid-cols-2 gap-1.5"
              >
                {BG_OPTIONS.map((bg) => {
                  const active = background === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onBackgroundChange(bg.id)}
                      className="ui-transition flex items-center gap-2 px-2 py-1.5 rounded-lg border cursor-pointer text-left"
                      style={{
                        fontSize: 'var(--text-sm)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        borderColor: active ? 'var(--accent)' : 'transparent',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded-sm shrink-0 border ${
                          bg.id === 'transparent' ? 'alpha-checker' : ''
                        }`}
                        style={{
                          background: bg.id === 'transparent' ? undefined : bg.preview,
                          borderColor: 'var(--border-strong)',
                        }}
                      />
                      <span className="truncate">{copy.backgrounds[bg.id]}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section
              className="flex flex-col gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <h2
                className="font-semibold"
                style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
              >
                {copy.backdropTextHeading}
              </h2>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.backdropTextEnable}
                </span>
                <input
                  type="checkbox"
                  checked={backdropText.enabled}
                  onChange={(e) =>
                    onBackdropTextChange({ ...backdropText, enabled: e.target.checked })
                  }
                  className="w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.backdropHeadlineLabel}
                </span>
                <input
                  type="text"
                  value={backdropText.headline}
                  maxLength={32}
                  onChange={(e) =>
                    onBackdropTextChange({ ...backdropText, headline: e.target.value })
                  }
                  className="px-2.5 py-1.5 rounded-lg border"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.backdropSublineLabel}
                </span>
                <input
                  type="text"
                  value={backdropText.subline}
                  maxLength={64}
                  onChange={(e) =>
                    onBackdropTextChange({ ...backdropText, subline: e.target.value })
                  }
                  className="px-2.5 py-1.5 rounded-lg border"
                  style={{
                    fontSize: 'var(--text-sm)',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              <label className="flex items-center justify-between gap-2">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.backdropColorLabel}
                </span>
                <input
                  type="color"
                  value={backdropText.color}
                  onChange={(e) =>
                    onBackdropTextChange({ ...backdropText, color: e.target.value })
                  }
                  className="w-8 h-7 rounded cursor-pointer border-0 bg-transparent"
                />
              </label>

              <SliderField
                label={copy.backdropOpacityLabel}
                valueText={`${Math.round(backdropText.opacity * 100)}%`}
                min={0.05}
                max={0.9}
                step={0.02}
                value={backdropText.opacity}
                onChange={(v) => onBackdropTextChange({ ...backdropText, opacity: v })}
              />
              <SliderField
                label={copy.backdropScaleLabel}
                valueText={`${backdropText.scale.toFixed(2)}×`}
                min={0.6}
                max={1.6}
                step={0.05}
                value={backdropText.scale}
                onChange={(v) => onBackdropTextChange({ ...backdropText, scale: v })}
              />
              <SliderField
                label={copy.backdropYOffsetLabel}
                valueText={backdropText.yOffset.toFixed(2)}
                min={-1.0}
                max={1.6}
                step={0.05}
                value={backdropText.yOffset}
                onChange={(v) => onBackdropTextChange({ ...backdropText, yOffset: v })}
              />
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}

interface SliderFieldProps {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

function SliderField({ label, valueText, min, max, step, value, onChange }: SliderFieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{label}</span>
        <span
          className="font-mono-num"
          style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
        >
          {valueText}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
