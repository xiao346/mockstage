import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Download,
  Languages,
  Laptop,
  Moon,
  Pause,
  Play,
  ShieldCheck,
  Sun,
  Video,
} from 'lucide-react';
import { StudioCopy } from '../i18n/copy';
import { GITHUB_LICENSE_URL, GITHUB_REPO_URL } from '../config/site';
import { DeviceFinish, DeviceType, Language, ThemeMode } from '../studio/schema';
import { LandingShowcaseCanvas, ShowcaseDevice } from './LandingShowcaseCanvas';

function GitHubMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export interface StudioLaunchSeed {
  device?: DeviceType;
  finish?: DeviceFinish;
  presetId?: string;
  startCustom?: boolean;
}

interface LandingPageProps {
  copy: StudioCopy;
  language: Language;
  theme: ThemeMode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onEnterStudio: (seed?: StudioLaunchSeed) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
}

const SHOWCASE_DEVICES: ShowcaseDevice[] = ['laptop', 'phone', 'duo'];
const SHOWCASE_FINISHES: { id: DeviceFinish; swatch: string }[] = [
  { id: 'titanium', swatch: '#9c9891' },
  { id: 'obsidian', swatch: '#1e2027' },
  { id: 'silver', swatch: '#d4d7dd' },
];

export function LandingPage({
  copy,
  language,
  theme,
  containerRef,
  onEnterStudio,
  onToggleLanguage,
  onToggleTheme,
}: LandingPageProps) {
  const [scrolled, setScrolled] = useState(false);
  const [heroDevice, setHeroDevice] = useState<ShowcaseDevice>('laptop');
  const [heroFinish, setHeroFinish] = useState<DeviceFinish>('titanium');
  const [previewPaused, setPreviewPaused] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [selectedModeIdx, setSelectedModeIdx] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const landing = copy.landing;
  const activeCameraMode = landing.cameraModes[selectedModeIdx] ?? landing.cameraModes[0];
  const heroBg =
    theme === 'dark'
      ? 'linear-gradient(180deg, rgba(16, 20, 30, 0.92), rgba(10, 12, 16, 0.96))'
      : 'linear-gradient(180deg, rgba(247, 248, 252, 0.95), rgba(235, 238, 246, 0.96))';

  const craftIcons = [Laptop, Video, Download, ShieldCheck];

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="landing-hero-glow min-h-dvh w-full outline-none"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Borderless sticky top header gaining frosted separation once scrolled */}
      <header
        className="sticky top-0 z-40 w-full ui-transition border-b"
        style={{
          backgroundColor: scrolled
            ? theme === 'dark'
              ? 'rgba(11, 12, 16, 0.84)'
              : 'rgba(244, 245, 247, 0.86)'
            : 'transparent',
          borderColor: scrolled ? 'var(--border-subtle)' : 'transparent',
          backdropFilter: scrolled ? 'blur(12px)' : 'none',
        }}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <a
            href="#"
            className="flex items-center gap-2.5 shrink-0 no-underline"
            style={{ color: 'var(--text-primary)' }}
          >
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#161a24" />
              <path
                d="M7 10.5L16 6.5L25 10.5V21.5L16 25.5L7 21.5V10.5Z"
                fill="none"
                stroke="#5294ff"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path
                d="M7 10.5L16 14.5L25 10.5M16 14.5V25.5"
                fill="none"
                stroke="#f3f5f8"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-bold tracking-tight" style={{ fontSize: '1.0625rem' }}>
              {copy.brandName}
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            <a
              href="#camera-craft"
              className="ui-transition font-medium no-underline hover:opacity-80"
              style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
            >
              {landing.nav.cameraCraft}
            </a>
            <a
              href="#studio-capabilities"
              className="ui-transition font-medium no-underline hover:opacity-80"
              style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
            >
              {landing.nav.capabilities}
            </a>
            <a
              href="#privacy-note"
              className="ui-transition font-medium no-underline hover:opacity-80"
              style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
            >
              {landing.nav.privacy}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={landing.nav.githubAria}
              title={landing.nav.githubAria}
              className="ui-transition flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg no-underline hover:opacity-85"
              style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--text-secondary)',
              }}
            >
              <GitHubMark size={15} />
              <span className="hidden sm:inline">{landing.nav.github}</span>
            </a>

            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={copy.switchLanguage}
              title={copy.switchLanguage}
              className="ui-transition flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer"
              style={{
                fontSize: 'var(--text-sm)',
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
              className="ui-transition p-1.5 rounded-lg cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {theme === 'dark' ? (
                <Sun size={15} aria-hidden="true" />
              ) : (
                <Moon size={15} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onEnterStudio({ device: heroDevice, finish: heroFinish })}
              className="ui-transition px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              {landing.nav.enterStudio}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section: Monumental centered headline + immediate live interactive 3D showcase */}
      <main>
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 pb-14 sm:pt-7 sm:pb-20 flex flex-col items-center text-center">
          <h1
            className="font-bold max-w-[22ch] text-balance"
            style={{
              fontSize: 'clamp(2.1rem, 4.4vw, 3.75rem)',
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
            }}
          >
            {landing.heroTitle}
          </h1>

          <p
            className="mt-3 max-w-[46ch] text-balance"
            style={{
              fontSize: 'var(--text-lg)',
              lineHeight: 1.55,
              color: 'var(--text-secondary)',
            }}
          >
            {landing.heroSubtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onEnterStudio({ device: heroDevice, finish: heroFinish })}
              className="ui-transition inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold cursor-pointer shadow-lg"
              style={{
                fontSize: 'var(--text-base)',
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              <span>{landing.heroCta}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-transition inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border font-semibold no-underline hover:opacity-90"
              style={{
                fontSize: 'var(--text-base)',
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <GitHubMark size={16} />
              <span>{landing.heroGithubCta}</span>
            </a>
          </div>

          {/* Interactive 3D Hardware Stage */}
          <div
            className="relative mt-6 w-full max-w-[960px] aspect-[4/3] sm:aspect-[16/9] max-h-[430px] rounded-2xl border overflow-hidden"
            style={{
              background: heroBg,
              borderColor: 'var(--border-strong)',
              boxShadow:
                theme === 'dark'
                  ? '0 32px 96px rgba(0, 0, 0, 0.56)'
                  : '0 28px 80px rgba(17, 19, 24, 0.14)',
            }}
          >
            <LandingShowcaseCanvas
              device={heroDevice}
              finish={heroFinish}
              paused={previewPaused}
              ariaLabel={landing.showcaseAriaLabel}
            />

            <button
              type="button"
              onClick={() => setPreviewPaused((p) => !p)}
              className="ui-transition absolute top-3.5 right-3.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor:
                  theme === 'dark' ? 'rgba(18, 20, 26, 0.84)' : 'rgba(255, 255, 255, 0.88)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {previewPaused ? (
                <Play size={13} aria-hidden="true" />
              ) : (
                <Pause size={13} aria-hidden="true" />
              )}
              <span>{previewPaused ? landing.playPreview : landing.pausePreview}</span>
            </button>

            <p
              className="absolute bottom-2.5 left-4 pointer-events-none whitespace-nowrap"
              style={{
                fontSize: 'var(--text-sm)',
                color: theme === 'dark' ? 'rgba(243, 245, 248, 0.58)' : 'var(--text-secondary)',
              }}
            >
              {landing.dragHint}
            </p>
          </div>

          {/* Connected segmented hardware & finish selectors */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <div
              role="radiogroup"
              aria-label={landing.deviceGroupLabel}
              className="inline-flex items-center p-1 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {SHOWCASE_DEVICES.map((d) => {
                const active = heroDevice === d;
                return (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setHeroDevice(d)}
                    className="ui-transition px-3.5 py-1.5 rounded-lg font-medium cursor-pointer"
                    style={{
                      fontSize: 'var(--text-sm)',
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {copy.devices[d]}
                  </button>
                );
              })}
            </div>

            <div
              role="radiogroup"
              aria-label={landing.finishGroupLabel}
              className="inline-flex items-center p-1 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {SHOWCASE_FINISHES.map((f) => {
                const active = heroFinish === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setHeroFinish(f.id)}
                    className="ui-transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer"
                    style={{
                      fontSize: 'var(--text-sm)',
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    <span
                      className="w-3 h-3 rounded-full border shrink-0"
                      style={{
                        backgroundColor: f.swatch,
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                    <span>{copy.finishes[f.id]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Chapter 1: Interactive 60/40 Camera Choreography Section */}
        <section
          id="camera-craft"
          className="landing-reveal max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-10 lg:gap-14 items-center">
            {/* Architectural Vector Camera Rig Visualizer */}
            <div
              className="rounded-2xl border p-5 sm:p-8"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <svg
                viewBox="0 0 560 300"
                className="w-full h-auto block"
                role="img"
                aria-label={activeCameraMode.title}
              >
                <defs>
                  <radialGradient id="stagePool" cx="50%" cy="54%" r="48%">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Studio floor grid */}
                <rect x="0" y="0" width="560" height="300" rx="14" fill="url(#stagePool)" />
                <ellipse
                  cx="280"
                  cy="168"
                  rx="210"
                  ry="88"
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeDasharray="4 6"
                />
                <ellipse
                  cx="280"
                  cy="168"
                  rx="132"
                  ry="54"
                  fill="none"
                  stroke="var(--border-subtle)"
                />

                {/* Center hardware silhouette */}
                <rect
                  x="228"
                  y="116"
                  width="104"
                  height="64"
                  rx="8"
                  fill="var(--bg-elevated)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.5"
                />
                <path
                  d="M 218 182 L 342 182 L 354 196 L 206 196 Z"
                  fill="var(--bg-elevated)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.5"
                />

                {/* Sightline cone */}
                <line
                  x1={activeCameraMode.camX}
                  y1={activeCameraMode.camY}
                  x2={activeCameraMode.targetX}
                  y2={activeCameraMode.targetY}
                  stroke="var(--accent)"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />

                {/* Smooth orbital trajectory spline */}
                <path
                  d={activeCameraMode.pathD}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Active camera node */}
                <circle
                  cx={activeCameraMode.camX}
                  cy={activeCameraMode.camY}
                  r="14"
                  fill="var(--accent)"
                  fillOpacity="0.18"
                />
                <circle
                  cx={activeCameraMode.camX}
                  cy={activeCameraMode.camY}
                  r="6"
                  fill="var(--accent)"
                />

                {/* Monospace optical readout */}
                <text
                  x="24"
                  y="272"
                  fill="var(--text-secondary)"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '14px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {activeCameraMode.metricLabel}
                </text>
              </svg>
            </div>

            {/* Mode switcher + launch CTA */}
            <div className="flex flex-col gap-5">
              <h2
                className="font-bold"
                style={{
                  fontSize: 'clamp(1.65rem, 2.8vw, 2.35rem)',
                  lineHeight: 1.18,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                }}
              >
                {landing.cameraHeading}
              </h2>

              <p
                className="max-w-[56ch]"
                style={{
                  fontSize: 'var(--text-base)',
                  lineHeight: 1.65,
                  color: 'var(--text-secondary)',
                }}
              >
                {landing.cameraBody}
              </p>

              <div
                role="radiogroup"
                aria-label={landing.cameraHeading}
                className="flex flex-col divide-y border-t border-b"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {landing.cameraModes.map((mode, idx) => {
                  const active = idx === selectedModeIdx;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedModeIdx(idx)}
                      className="ui-transition text-left py-3.5 px-3 cursor-pointer"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="font-semibold"
                          style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}
                        >
                          {mode.title}
                        </span>
                        <span
                          className="font-mono-num"
                          style={{
                            fontSize: 'var(--text-sm)',
                            color: active ? 'var(--accent)' : 'var(--text-secondary)',
                          }}
                        >
                          {mode.metricLabel}
                        </span>
                      </div>
                      <p
                        className="mt-1"
                        style={{
                          fontSize: 'var(--text-sm)',
                          lineHeight: 1.5,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {mode.summary}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() =>
                    onEnterStudio({
                      device: activeCameraMode.recommendedDevice ?? heroDevice,
                      finish: heroFinish,
                      presetId: activeCameraMode.presetId,
                      startCustom: activeCameraMode.startCustom,
                    })
                  }
                  className="ui-transition inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold cursor-pointer"
                  style={{
                    fontSize: 'var(--text-base)',
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-text)',
                  }}
                >
                  <span>{landing.startWithMove}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 2: Architectural Hairline 2x2 Capabilities Grid */}
        <section
          id="studio-capabilities"
          className="landing-reveal max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2
            className="font-bold max-w-[28ch] mb-10"
            style={{
              fontSize: 'clamp(1.65rem, 2.8vw, 2.35rem)',
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary)',
            }}
          >
            {landing.craftHeading}
          </h2>

          <div
            className="grid grid-cols-1 md:grid-cols-2 border-t border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {landing.craftItems.map((item, idx) => {
              const Icon = craftIcons[idx] ?? Laptop;
              const isPrivacy = item.id === 'privacy';
              const isRightCol = idx % 2 === 1;
              const isBottomRow = idx >= 2;
              return (
                <div
                  key={item.id}
                  id={isPrivacy ? 'privacy-note' : undefined}
                  className={`py-8 ${
                    isRightCol ? 'md:pl-10 md:border-l' : 'md:pr-10'
                  } ${isBottomRow ? 'border-t' : idx > 0 ? 'border-t md:border-t-0' : ''}`}
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <Icon
                    size={22}
                    aria-hidden="true"
                    style={{ color: 'var(--accent)' }}
                  />
                  <h3
                    className="mt-4 font-semibold"
                    style={{
                      fontSize: 'var(--text-lg)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    className="mt-2 max-w-[50ch]"
                    style={{
                      fontSize: 'var(--text-base)',
                      lineHeight: 1.65,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chapter 3: Closing Horizon */}
        <section className="landing-reveal max-w-[1200px] mx-auto px-4 sm:px-6 py-20 sm:py-28 flex flex-col items-center text-center">
          <h2
            className="font-bold max-w-[22ch]"
            style={{
              fontSize: 'clamp(1.85rem, 3.6vw, 3rem)',
              lineHeight: 1.14,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
            }}
          >
            {landing.closingHeading}
          </h2>

          <div className="mt-7">
            <button
              type="button"
              onClick={() => onEnterStudio({ device: heroDevice, finish: heroFinish })}
              className="ui-transition inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold cursor-pointer shadow-lg"
              style={{
                fontSize: 'var(--text-base)',
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              <span>{landing.closingCta}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
            <span className="font-bold" style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}>
              {copy.brandName}
            </span>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {landing.footerNote}
            </p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-transition inline-flex items-center gap-1.5 font-medium no-underline hover:opacity-80"
              style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
            >
              <GitHubMark size={14} />
              <span>{landing.footerGithub}</span>
            </a>
            <a
              href={GITHUB_LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-transition font-medium no-underline hover:opacity-80"
              style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
            >
              {landing.footerLicense}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
