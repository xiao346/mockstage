import { useState } from 'react';
import { Check, Plus, Save, Trash2, X } from 'lucide-react';
import { StudioCopy } from '../i18n/copy';
import { CINEMATIC_PRESETS } from '../studio/animation/presets';
import { CustomPreset, DeviceFinish, DeviceOptions, DeviceType } from '../studio/schema';

interface PresetRailProps {
  copy: StudioCopy;
  activePresetId: string;
  customPresets: CustomPreset[];
  durationSec: number;
  device: DeviceType;
  finish: DeviceFinish;
  deviceOptions: DeviceOptions;
  currentLidAngle: number;
  onSelectPreset: (presetId: string) => void;
  onSelectCustomPreset: (presetId: string) => void;
  onStartNewCustomMove: () => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  onSelectFinish: (finish: DeviceFinish) => void;
  onLidAnglePreview: (deg: number) => void;
  onToggleDynamicIsland: (enabled: boolean) => void;
  onToggleTrafficLights: (enabled: boolean) => void;
}

const FINISH_SWATCHES: { id: DeviceFinish; color: string }[] = [
  { id: 'titanium', color: '#9c9891' },
  { id: 'obsidian', color: '#1e2027' },
  { id: 'silver', color: '#d4d7dd' },
  { id: 'white', color: '#f2f3f7' },
];

export function PresetRail({
  copy,
  activePresetId,
  customPresets,
  durationSec,
  device,
  finish,
  deviceOptions,
  currentLidAngle,
  onSelectPreset,
  onSelectCustomPreset,
  onStartNewCustomMove,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onSelectFinish,
  onLidAnglePreview,
  onToggleDynamicIsland,
  onToggleTrafficLights,
}: PresetRailProps) {
  const [isSavingCustom, setIsSavingCustom] = useState(false);
  const [customName, setCustomName] = useState('');

  const handleConfirmSave = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setCustomName('');
    setIsSavingCustom(false);
  };

  return (
    <aside
      className="studio-scroll flex flex-col gap-5 p-3.5 overflow-y-auto h-full border-r"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* 8 Cinematic camera presets */}
      <section>
        <h2
          className="font-semibold mb-2.5"
          style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
        >
          {copy.presetsHeading}
        </h2>
        <div role="radiogroup" aria-label={copy.presetsHeading} className="flex flex-col gap-1.5">
          {CINEMATIC_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            const info = copy.presets[preset.id];
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectPreset(preset.id)}
                className="ui-transition text-left px-2.5 py-2 rounded-lg border cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: active ? 'var(--accent)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-semibold"
                    style={{
                      fontSize: 'var(--text-sm)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {info.name}
                  </span>
                  <span
                    className="font-mono-num"
                    style={{
                      fontSize: 'var(--text-sm)',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {preset.durationSec}s
                  </span>
                </div>
                <p
                  className="mt-0.5 leading-snug"
                  style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                >
                  {info.summary}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom camera moves selector & builder */}
      <section className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2
            className="font-semibold"
            style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
          >
            {copy.customMovesHeading}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-1.5 mb-2.5">
          <button
            type="button"
            onClick={onStartNewCustomMove}
            className="ui-transition flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Plus size={14} aria-hidden="true" />
            <span className="truncate">{copy.newCustomMove}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCustomName('');
              setIsSavingCustom((v) => !v);
            }}
            className="ui-transition flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border font-medium cursor-pointer"
            style={{
              fontSize: 'var(--text-sm)',
              backgroundColor: isSavingCustom ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              borderColor: isSavingCustom ? 'var(--accent)' : 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Save size={14} aria-hidden="true" />
            <span className="truncate">{copy.saveCurrentMove}</span>
          </button>
        </div>

        {isSavingCustom && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleConfirmSave();
            }}
            className="flex items-center gap-1.5 mb-2.5"
          >
            <input
              type="text"
              autoFocus
              maxLength={28}
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={copy.customMovePlaceholder}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--accent)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              disabled={!customName.trim()}
              aria-label={copy.saveCurrentMove}
              className="ui-transition p-1.5 rounded-lg cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              <Check size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsSavingCustom(false)}
              aria-label={copy.cancelExport}
              className="ui-transition p-1.5 rounded-lg border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </form>
        )}

        <div role="radiogroup" aria-label={copy.customMovesHeading} className="flex flex-col gap-1.5">
          {activePresetId === 'custom' && (
            <div
              className="px-2.5 py-2 rounded-lg border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-semibold"
                  style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
                >
                  {copy.customActiveLabel}
                </span>
                <span
                  className="font-mono-num"
                  style={{ fontSize: 'var(--text-sm)', color: 'var(--accent)' }}
                >
                  {durationSec}s
                </span>
              </div>
              <p
                className="mt-0.5 leading-snug"
                style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
              >
                {copy.customActiveSummary}
              </p>
            </div>
          )}

          {customPresets.map((cp) => {
            const active = activePresetId === cp.id;
            return (
              <div
                key={cp.id}
                className="ui-transition flex items-center gap-1 rounded-lg border pr-1.5"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: active ? 'var(--accent)' : 'transparent',
                }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectCustomPreset(cp.id)}
                  className="flex-1 min-w-0 text-left px-2.5 py-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-semibold truncate"
                      style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
                    >
                      {cp.name}
                    </span>
                    <span
                      className="font-mono-num shrink-0"
                      style={{
                        fontSize: 'var(--text-sm)',
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      {cp.durationSec}s
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomPreset(cp.id)}
                  aria-label={`${copy.deleteCustomMove}: ${cp.name}`}
                  title={copy.deleteCustomMove}
                  className="ui-transition p-1 rounded cursor-pointer shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            );
          })}

          {customPresets.length === 0 && activePresetId !== 'custom' && (
            <p
              className="leading-snug"
              style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
            >
              {copy.customEmptyHint}
            </p>
          )}
        </div>
      </section>

      {/* Hardware finish swatches */}
      <section className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <h2
          className="font-semibold mb-2.5"
          style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
        >
          {copy.finishHeading}
        </h2>
        <div role="radiogroup" aria-label={copy.finishHeading} className="grid grid-cols-2 gap-1.5">
          {FINISH_SWATCHES.map((swatch) => {
            const active = finish === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectFinish(swatch.id)}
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
                  className="w-3.5 h-3.5 rounded-full shrink-0 border"
                  style={{
                    backgroundColor: swatch.color,
                    borderColor: 'rgba(138, 148, 168, 0.5)',
                  }}
                />
                <span className="truncate">{copy.finishes[swatch.id]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Contextual device mechanics */}
      <section className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <h2
          className="font-semibold mb-2.5"
          style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
        >
          {copy.deviceControlsHeading}
        </h2>
        <div className="flex flex-col gap-3">
          {(device === 'laptop' || device === 'duo') && (
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {copy.lidAngleLabel}
                </span>
                <span
                  className="font-mono-num"
                  style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
                >
                  {Math.round(currentLidAngle)}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={135}
                step={1}
                value={Math.round(currentLidAngle)}
                onChange={(e) => onLidAnglePreview(Number(e.target.value))}
              />
            </label>
          )}

          {(device === 'phone' || device === 'duo') && (
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.dynamicIslandLabel}
              </span>
              <input
                type="checkbox"
                checked={deviceOptions.dynamicIsland}
                onChange={(e) => onToggleDynamicIsland(e.target.checked)}
                className="w-4 h-4 cursor-pointer"
              />
            </label>
          )}

          {device === 'glass' && (
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {copy.windowControlsLabel}
              </span>
              <input
                type="checkbox"
                checked={deviceOptions.trafficLights}
                onChange={(e) => onToggleTrafficLights(e.target.checked)}
                className="w-4 h-4 cursor-pointer"
              />
            </label>
          )}
        </div>
      </section>
    </aside>
  );
}
