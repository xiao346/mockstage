import { useRef } from 'react';
import {
  Download,
  FolderOpen,
  Languages,
  Laptop,
  Layers,
  Monitor,
  Moon,
  Radio,
  Save,
  Smartphone,
  Square,
  Sun,
  Tablet,
  Upload,
  Video,
} from 'lucide-react';
import { ASPECT_OPTIONS, StudioCopy } from '../i18n/copy';
import { GITHUB_REPO_URL } from '../config/site';
import { AspectRatioId, DeviceType, Language, ThemeMode } from '../studio/schema';

interface TopBarProps {
  copy: StudioCopy;
  language: Language;
  theme: ThemeMode;
  device: DeviceType;
  aspectRatio: AspectRatioId;
  isRecording: boolean;
  recordingSeconds: number;
  onDeviceChange: (device: DeviceType) => void;
  onAspectChange: (aspect: AspectRatioId) => void;
  onUploadFile: (file: File) => void;
  onToggleRecord: () => void;
  onSaveProject: () => void;
  onLoadProject: (file: File) => void;
  onOpenExport: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onReturnHome?: () => void;
}

const DEVICE_ITEMS: { id: DeviceType; icon: typeof Laptop }[] = [
  { id: 'laptop', icon: Laptop },
  { id: 'phone', icon: Smartphone },
  { id: 'display', icon: Monitor },
  { id: 'tablet', icon: Tablet },
  { id: 'glass', icon: Square },
  { id: 'duo', icon: Layers },
];

export function TopBar({
  copy,
  language,
  theme,
  device,
  aspectRatio,
  isRecording,
  recordingSeconds,
  onDeviceChange,
  onAspectChange,
  onUploadFile,
  onToggleRecord,
  onSaveProject,
  onLoadProject,
  onOpenExport,
  onToggleLanguage,
  onToggleTheme,
  onReturnHome,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  return (
    <header
      className="flex items-center justify-between gap-2 px-3 py-2 border-b shrink-0 flex-wrap"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
        minHeight: '52px',
      }}
    >
      {/* Brand masthead */}
      <button
        type="button"
        onClick={onReturnHome}
        aria-label={copy.landing.backToHome}
        title={copy.landing.backToHome}
        className="flex items-center gap-2 shrink-0 cursor-pointer rounded-md py-0.5 px-1 -ml-1 ui-transition hover:opacity-85"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="32" height="32" rx="8" fill="#161a24" />
          <path
            d="M7 10l9-4 9 4v12l-9 4-9-4V10z"
            fill="none"
            stroke="#5294ff"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M7 10l9 4 9-4M16 14v12"
            fill="none"
            stroke="#f3f5f8"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="font-bold tracking-tight"
          style={{ fontSize: '1.0625rem', color: 'var(--text-primary)' }}
        >
          {copy.brandName}
        </span>
      </button>

      {/* Hardware segmented selector */}
      <div
        role="radiogroup"
        aria-label="Device mockup"
        className="flex items-center p-0.5 rounded-lg border overflow-x-auto max-w-full"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {DEVICE_ITEMS.map(({ id, icon: Icon }) => {
          const active = device === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onDeviceChange(id)}
              className="ui-transition flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer shrink-0"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: active ? 'var(--bg-panel)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                boxShadow: active ? '0 1px 2px rgba(0,0,0,0.2)' : 'none',
              }}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{copy.devices[id]}</span>
            </button>
          );
        })}
      </div>

      {/* Aspect ratio segmented control */}
      <div
        role="radiogroup"
        aria-label="Aspect ratio"
        className="hidden sm:flex items-center p-0.5 rounded-lg border"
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
              className="ui-transition font-mono-num px-2 py-1 rounded-md font-medium cursor-pointer"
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

      {/* Action controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadFile(file);
            e.target.value = '';
          }}
        />
        <input
          ref={projectInputRef}
          type="file"
          accept="application/json,.json,.mockstage.json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onLoadProject(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="ui-transition flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer"
          style={{
            fontSize: 'var(--text-sm)',
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <Upload size={14} aria-hidden="true" />
          <span className="hidden xl:inline">{copy.uploadMedia}</span>
        </button>

        <button
          type="button"
          onClick={onToggleRecord}
          className="ui-transition flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer"
          style={{
            fontSize: 'var(--text-sm)',
            backgroundColor: isRecording ? 'var(--danger-soft)' : 'var(--bg-elevated)',
            borderColor: isRecording ? 'var(--danger)' : 'var(--border-subtle)',
            color: isRecording ? 'var(--danger)' : 'var(--text-primary)',
          }}
        >
          {isRecording ? (
            <Radio size={14} aria-hidden="true" />
          ) : (
            <Video size={14} aria-hidden="true" />
          )}
          <span className="hidden xl:inline">
            {isRecording ? `${copy.stopRecording} (${recordingSeconds}s)` : copy.recordScreen}
          </span>
        </button>

        <button
          type="button"
          onClick={onSaveProject}
          aria-label={copy.saveProject}
          title={copy.saveProject}
          className="ui-transition hidden md:flex p-1.5 rounded-lg border cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Save size={15} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => projectInputRef.current?.click()}
          aria-label={copy.loadProject}
          title={copy.loadProject}
          className="ui-transition hidden md:flex p-1.5 rounded-lg border cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <FolderOpen size={15} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={copy.switchLanguage}
          title={copy.switchLanguage}
          className="ui-transition flex items-center gap-1 px-2 py-1.5 rounded-lg border font-medium cursor-pointer"
          style={{
            fontSize: 'var(--text-sm)',
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Languages size={14} aria-hidden="true" />
          <span>{language === 'zh' ? 'EN' : '中文'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? copy.switchThemeToLight : copy.switchThemeToDark}
          title={theme === 'dark' ? copy.switchThemeToLight : copy.switchThemeToDark}
          className="ui-transition p-1.5 rounded-lg border cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {theme === 'dark' ? (
            <Sun size={15} aria-hidden="true" />
          ) : (
            <Moon size={15} aria-hidden="true" />
          )}
        </button>

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={copy.landing.nav.githubAria}
          title={copy.landing.nav.githubAria}
          className="ui-transition p-1.5 rounded-lg border flex items-center justify-center"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
        </a>

        <button
          type="button"
          onClick={onOpenExport}
          className="ui-transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
          style={{
            fontSize: 'var(--text-sm)',
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          <Download size={14} aria-hidden="true" />
          <span>{copy.exportCta}</span>
        </button>
      </div>
    </header>
  );
}
