import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ExportDialog } from './components/ExportDialog';
import { InspectorPanel } from './components/InspectorPanel';
import { LandingPage, StudioLaunchSeed } from './components/LandingPage';
import { PresetRail } from './components/PresetRail';
import { TimelineBar } from './components/TimelineBar';
import { TopBar } from './components/TopBar';
import { ViewportStage } from './components/ViewportStage';
import { COPY } from './i18n/copy';
import { StudioEngine } from './studio/StudioEngine';
import { quatToEulerDeg, sampleTimeline, sortKeyframes } from './studio/animation/interpolator';
import {
  CINEMATIC_PRESETS,
  clonePresetKeyframes,
  createBlankCustomKeyframes,
} from './studio/animation/presets';
import {
  AntiAliasMode,
  AspectRatioId,
  BackdropTextSettings,
  BackgroundStyleId,
  CustomPreset,
  DEFAULT_BACKDROP_TEXT,
  DEFAULT_DEVICE_OPTIONS,
  DEFAULT_LIGHTING,
  DeviceFinish,
  DeviceOptions,
  DeviceType,
  EasingType,
  Keyframe,
  Language,
  LightingSettings,
  MediaSlotInfo,
  ProjectSnapshot,
  TextureFitMode,
  ThemeMode,
  Vec3Tuple,
} from './studio/schema';
import {
  ActiveScreenCapture,
  isScreenCaptureSupported,
  startScreenCapture,
} from './studio/textures/screenCapture';

type MobilePane = 'stage' | 'presets' | 'timeline' | 'inspector';

const MAX_HISTORY = 40;
const CUSTOM_PRESETS_KEY = 'mockstage-custom-presets-v1';

function loadSavedCustomPresets(): CustomPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomPreset =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CustomPreset).id === 'string' &&
        typeof (item as CustomPreset).name === 'string' &&
        typeof (item as CustomPreset).durationSec === 'number' &&
        Array.isArray((item as CustomPreset).keyframes) &&
        (item as CustomPreset).keyframes.length >= 2
    );
  } catch {
    return [];
  }
}

function persistCustomPresets(list: CustomPreset[]): void {
  try {
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function detectInitialLanguage(): Language {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) {
    return 'zh';
  }
  return 'en';
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('mockstage-color-scheme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function isValidProjectSnapshot(raw: unknown): raw is ProjectSnapshot {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj.version === 2 &&
    typeof obj.device === 'string' &&
    typeof obj.finish === 'string' &&
    typeof obj.aspectRatio === 'string' &&
    typeof obj.background === 'string' &&
    typeof obj.durationSec === 'number' &&
    Array.isArray(obj.keyframes) &&
    obj.keyframes.length >= 2 &&
    typeof obj.lighting === 'object' &&
    typeof obj.backdropText === 'object'
  );
}

interface StudioWorkspaceProps {
  language: Language;
  theme: ThemeMode;
  launchSeed?: StudioLaunchSeed;
  rootRef: React.RefObject<HTMLDivElement | null>;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onReturnHome: () => void;
}

function getInitialStudioSeed(seed?: StudioLaunchSeed): {
  device: DeviceType;
  finish: DeviceFinish;
  presetId: string;
  durationSec: number;
  keyframes: Keyframe[];
  selectedKeyframeId: string | null;
  autoPlay: boolean;
} {
  const initialFinish: DeviceFinish = seed?.finish ?? 'titanium';
  if (seed?.startCustom) {
    const kfs = createBlankCustomKeyframes();
    return {
      device: seed.device ?? 'laptop',
      finish: initialFinish,
      presetId: 'custom',
      durationSec: 4.5,
      keyframes: kfs,
      selectedKeyframeId: kfs[0]?.id ?? null,
      autoPlay: false,
    };
  }
  const matched =
    (seed?.presetId ? CINEMATIC_PRESETS.find((p) => p.id === seed.presetId) : undefined) ??
    CINEMATIC_PRESETS[0];
  const kfs = clonePresetKeyframes(matched.id);
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    device: seed?.device ?? matched.recommendedDevice ?? 'laptop',
    finish: initialFinish,
    presetId: matched.id,
    durationSec: matched.durationSec,
    keyframes: kfs,
    selectedKeyframeId: kfs[kfs.length - 1]?.id ?? null,
    autoPlay: !prefersReduced,
  };
}

function StudioWorkspace({
  language,
  theme,
  launchSeed,
  rootRef,
  onToggleLanguage,
  onToggleTheme,
  onReturnHome,
}: StudioWorkspaceProps) {
  const [initialSeed] = useState(() => getInitialStudioSeed(launchSeed));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<StudioEngine | null>(null);
  const captureRef = useRef<ActiveScreenCapture | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const timeListenersRef = useRef<Set<(t: number) => void>>(new Set());

  const subscribeTime = useCallback((listener: (t: number) => void) => {
    timeListenersRef.current.add(listener);
    return () => {
      timeListenersRef.current.delete(listener);
    };
  }, []);

  const copy = COPY[language];

  const [device, setDevice] = useState<DeviceType>(initialSeed.device);
  const [finish, setFinish] = useState<DeviceFinish>(initialSeed.finish);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>('16:9');
  const [background, setBackground] = useState<BackgroundStyleId>('obsidian-glow');
  const [fitMode, setFitMode] = useState<TextureFitMode>('fill');
  const [aaMode, setAaMode] = useState<AntiAliasMode>('ultra');
  const [lighting, setLighting] = useState<LightingSettings>(DEFAULT_LIGHTING);
  const [backdropText, setBackdropText] = useState<BackdropTextSettings>(DEFAULT_BACKDROP_TEXT);
  const [deviceOptions, setDeviceOptions] = useState<DeviceOptions>(DEFAULT_DEVICE_OPTIONS);

  const [activePresetId, setActivePresetId] = useState<string>(initialSeed.presetId);
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(loadSavedCustomPresets);
  const [durationSec, setDurationSec] = useState<number>(initialSeed.durationSec);
  const [loop, setLoop] = useState<boolean>(true);
  const [keyframes, setKeyframes] = useState<Keyframe[]>(initialSeed.keyframes);
  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(
    initialSeed.selectedKeyframeId
  );

  const [undoStack, setUndoStack] = useState<ProjectSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<ProjectSnapshot[]>([]);

  const [normalizedTime, setNormalizedTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(initialSeed.autoPlay);
  const [manualCameraActive, setManualCameraActive] = useState<boolean>(false);

  const [primaryMedia, setPrimaryMedia] = useState<MediaSlotInfo | null>(null);
  const [secondaryMedia, setSecondaryMedia] = useState<MediaSlotInfo | null>(null);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [isMotionRecording, setIsMotionRecording] = useState<boolean>(false);
  const [autoKeyEnabled, setAutoKeyEnabled] = useState<boolean>(true);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>('stage');
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const isCustomMode = activePresetId === 'custom' || activePresetId.startsWith('custom-');
  const customModeRef = useRef<boolean>(isCustomMode);
  customModeRef.current = isCustomMode;
  const autoKeyRef = useRef<boolean>(autoKeyEnabled);
  autoKeyRef.current = autoKeyEnabled;
  const cameraCommitHandlerRef = useRef<
    ((cam: { cameraPos: Vec3Tuple; cameraTarget: Vec3Tuple; fov: number; time: number }) => void) | null
  >(null);
  const motionRecordFinishRef = useRef<
    ((recordedKfs: Keyframe[], recordedDurationSec: number) => void) | null
  >(null);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const createSnapshot = useCallback((): ProjectSnapshot => {
    return {
      version: 2,
      device,
      finish,
      aspectRatio,
      background,
      fitMode,
      aaMode,
      durationSec,
      loop,
      activePresetId,
      keyframes: keyframes.map((k) => ({
        ...k,
        cameraPos: { ...k.cameraPos },
        cameraTarget: { ...k.cameraTarget },
        devicePos: { ...k.devicePos },
        deviceRot: { ...k.deviceRot },
      })),
      selectedKeyframeId,
      lighting: { ...lighting },
      backdropText: { ...backdropText },
      deviceOptions: { ...deviceOptions },
    };
  }, [
    activePresetId,
    aaMode,
    aspectRatio,
    backdropText,
    background,
    device,
    deviceOptions,
    durationSec,
    finish,
    fitMode,
    keyframes,
    lighting,
    loop,
    selectedKeyframeId,
  ]);

  const applySnapshot = useCallback((snap: ProjectSnapshot) => {
    setDevice(snap.device);
    setFinish(snap.finish);
    setAspectRatio(snap.aspectRatio);
    setBackground(snap.background);
    setFitMode(snap.fitMode);
    if (snap.aaMode) setAaMode(snap.aaMode);
    setDurationSec(snap.durationSec);
    setLoop(snap.loop);
    setActivePresetId(snap.activePresetId);
    setKeyframes(snap.keyframes);
    setSelectedKeyframeId(snap.selectedKeyframeId);
    setLighting(snap.lighting);
    setBackdropText(snap.backdropText);
    setDeviceOptions(snap.deviceOptions);
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const snap = createSnapshot();
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snap]);
    setRedoStack([]);
  }, [createSnapshot]);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      const current = createSnapshot();
      setRedoStack((r) => [...r.slice(-(MAX_HISTORY - 1)), current]);
      applySnapshot(target);
      return prev.slice(0, -1);
    });
  }, [applySnapshot, createSnapshot]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      const current = createSnapshot();
      setUndoStack((u) => [...u.slice(-(MAX_HISTORY - 1)), current]);
      applySnapshot(target);
      return prev.slice(0, -1);
    });
  }, [applySnapshot, createSnapshot]);

  // Mount StudioEngine once while StudioWorkspace is active
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new StudioEngine(canvas, {
      onTimeUpdate: (t) => setNormalizedTime(t),
      onManualOrbit: () => {
        setIsPlaying(false);
        if (!customModeRef.current || !autoKeyRef.current) {
          setManualCameraActive(true);
        }
        if (engineRef.current) {
          setNormalizedTime(engineRef.current.getNormalizedTime());
        }
      },
      onCameraCommit: (cam) => cameraCommitHandlerRef.current?.(cam),
      onMotionRecordFinish: (kfs, dur) => motionRecordFinishRef.current?.(kfs, dur),
    });
    engineRef.current = engine;
    const unsubscribeTime = engine.subscribeTime((t) => {
      for (const listener of timeListenersRef.current) {
        listener(t);
      }
    });

    return () => {
      unsubscribeTime();
      if (recordTimerRef.current !== null) window.clearInterval(recordTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      void captureRef.current?.stop();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setDevice(device, finish, deviceOptions);
  }, [device, finish, deviceOptions]);

  useEffect(() => {
    engineRef.current?.setTimeline(keyframes, durationSec, loop);
  }, [keyframes, durationSec, loop]);

  useEffect(() => {
    engineRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    engineRef.current?.setBackground(background);
  }, [background]);

  useEffect(() => {
    engineRef.current?.setFitMode(fitMode);
  }, [fitMode]);

  useEffect(() => {
    engineRef.current?.setAntiAliasMode(aaMode);
  }, [aaMode]);

  useEffect(() => {
    engineRef.current?.setAutoSafeFraming(!isCustomMode);
  }, [isCustomMode]);

  useEffect(() => {
    engineRef.current?.setLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    engineRef.current?.setBackdropText(backdropText);
  }, [backdropText]);

  const handleStageResize = useCallback((w: number, h: number) => {
    engineRef.current?.resize(w, h);
  }, []);

  const handleUploadMedia = useCallback(
    async (slot: 'primary' | 'secondary', file: File) => {
      const engine = engineRef.current;
      if (!engine) return;
      try {
        const info = await engine.setMediaFile(slot, file);
        if (slot === 'primary') setPrimaryMedia(info);
        else setSecondaryMedia(info);
        showToast(copy.toasts.mediaLoaded);
      } catch {
        showToast(copy.toasts.mediaError, 'error');
      }
    },
    [copy.toasts.mediaError, copy.toasts.mediaLoaded, showToast]
  );

  // Global Ctrl+V paste, Space play/pause, Ctrl+Z / Ctrl+Y Undo/Redo
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void handleUploadMedia('primary', file);
            break;
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (exportOpen) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (engineRef.current?.isRecordingMotion()) {
          engineRef.current.stopMotionRecording(false);
          return;
        }
        engineRef.current?.flushPendingCameraCommit();
        setIsPlaying((prev) => {
          const next = !prev;
          if (next) {
            setManualCameraActive(false);
          } else if (engineRef.current) {
            setNormalizedTime(engineRef.current.getNormalizedTime());
          }
          return next;
        });
      }
    };

    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [exportOpen, handleRedo, handleUndo, handleUploadMedia]);

  const handleSelectPreset = (presetId: string) => {
    const preset = CINEMATIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    pushUndoSnapshot();
    if (preset.recommendedDevice) {
      setDevice(preset.recommendedDevice);
    }
    const cloned = clonePresetKeyframes(presetId);
    setActivePresetId(presetId);
    setDurationSec(preset.durationSec);
    setKeyframes(cloned);
    setSelectedKeyframeId(cloned[cloned.length - 1]?.id ?? null);
    setManualCameraActive(false);
    setNormalizedTime(0);
    engineRef.current?.setNormalizedTime(0);
    setIsPlaying(true);
  };

  const handleSelectCustomPreset = (presetId: string) => {
    const found = customPresets.find((p) => p.id === presetId);
    if (!found) return;
    pushUndoSnapshot();
    const cloned = found.keyframes.map((k) => ({
      ...k,
      cameraPos: { ...k.cameraPos },
      cameraTarget: { ...k.cameraTarget },
      devicePos: { ...k.devicePos },
      deviceRot: { ...k.deviceRot },
    }));
    setActivePresetId(found.id);
    setDurationSec(found.durationSec);
    setLoop(found.loop);
    setKeyframes(cloned);
    setSelectedKeyframeId(cloned[cloned.length - 1]?.id ?? null);
    setManualCameraActive(false);
    setNormalizedTime(0);
    engineRef.current?.setNormalizedTime(0);
    setIsPlaying(true);
  };

  const handleStartNewCustomMove = () => {
    pushUndoSnapshot();
    if (engineRef.current?.isRecordingMotion()) {
      engineRef.current.stopMotionRecording(false);
    }
    engineRef.current?.flushPendingCameraCommit();
    const cam = engineRef.current?.captureCameraState();
    const customKfs = createBlankCustomKeyframes(cam);
    setActivePresetId('custom');
    setAutoKeyEnabled(true);
    setDurationSec(4.5);
    setKeyframes(customKfs);
    setSelectedKeyframeId(customKfs[0]?.id ?? null);
    setManualCameraActive(false);
    setNormalizedTime(0);
    setIsPlaying(false);
    engineRef.current?.setAutoSafeFraming(false);
    engineRef.current?.setTimeline(customKfs, 4.5, loop);
    engineRef.current?.setNormalizedTime(0);
    showToast(copy.toasts.customMoveStarted);
  };

  cameraCommitHandlerRef.current = (cam) => {
    if (!customModeRef.current || !autoKeyRef.current) return;
    pushUndoSnapshot();

    const t = Number(cam.time.toFixed(3));
    const nearest = keyframes.reduce<Keyframe | null>((best, curr) => {
      if (!best) return curr;
      return Math.abs(curr.time - t) < Math.abs(best.time - t) ? curr : best;
    }, null);

    if (nearest && Math.abs(nearest.time - t) <= 0.045) {
      setKeyframes((prev) =>
        prev.map((k) =>
          k.id === nearest.id
            ? {
                ...k,
                cameraPos: { ...cam.cameraPos },
                cameraTarget: { ...cam.cameraTarget },
                fov: cam.fov,
              }
            : k
        )
      );
      setSelectedKeyframeId(nearest.id);
    } else {
      const pose = sampleTimeline(keyframes, t);
      const newKf: Keyframe = {
        id: `kf-${Date.now()}`,
        time: t,
        cameraPos: { ...cam.cameraPos },
        cameraTarget: { ...cam.cameraTarget },
        fov: cam.fov,
        cameraRoll: pose.cameraRoll,
        devicePos: { x: pose.devicePos.x, y: pose.devicePos.y, z: pose.devicePos.z },
        deviceRot: quatToEulerDeg(pose.deviceQuat),
        lidAngle: pose.lidAngle,
        duoSpread: pose.duoSpread,
        easing: 'linear',
      };
      setKeyframes((prev) => {
        const sorted = sortKeyframes([...prev, newKf]);
        return sorted.map((k, idx) =>
          idx > 0 && idx < sorted.length - 1 ? { ...k, easing: 'linear' } : k
        );
      });
      setSelectedKeyframeId(newKf.id);
    }
    setManualCameraActive(false);
    showToast(copy.toasts.keyframeAutoSaved);
  };

  motionRecordFinishRef.current = (recordedKfs, recordedDurationSec) => {
    pushUndoSnapshot();
    setIsMotionRecording(false);
    setActivePresetId('custom');
    setDurationSec(recordedDurationSec);
    setKeyframes(recordedKfs);
    setSelectedKeyframeId(recordedKfs[recordedKfs.length - 1]?.id ?? null);
    setManualCameraActive(false);
    setNormalizedTime(0);
    engineRef.current?.setAutoSafeFraming(false);
    engineRef.current?.setTimeline(recordedKfs, recordedDurationSec, loop);
    engineRef.current?.setNormalizedTime(0);
    setIsPlaying(true);
    showToast(copy.toasts.cameraMoveRecorded);
  };

  const handleToggleMotionRecord = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isMotionRecording || engine.isRecordingMotion()) {
      engine.stopMotionRecording(false);
      return;
    }
    if (!isCustomMode) {
      pushUndoSnapshot();
      const cam = engine.captureCameraState();
      const customKfs = createBlankCustomKeyframes(cam);
      setActivePresetId('custom');
      setKeyframes(customKfs);
      setSelectedKeyframeId(customKfs[0]?.id ?? null);
      engine.setTimeline(customKfs, durationSec, loop);
    }
    engine.setAutoSafeFraming(false);
    setIsPlaying(false);
    setManualCameraActive(false);
    setIsMotionRecording(true);
    engine.startMotionRecording();
  };

  const handleSaveCustomPreset = (name: string) => {
    const next: CustomPreset = {
      id: `custom-${Date.now()}`,
      name,
      durationSec,
      loop,
      keyframes: keyframes.map((k) => ({
        ...k,
        cameraPos: { ...k.cameraPos },
        cameraTarget: { ...k.cameraTarget },
        devicePos: { ...k.devicePos },
        deviceRot: { ...k.deviceRot },
      })),
      createdAt: Date.now(),
    };
    setCustomPresets((prev) => {
      const updated = [next, ...prev];
      persistCustomPresets(updated);
      return updated;
    });
    setActivePresetId(next.id);
    showToast(copy.toasts.customPresetSaved);
  };

  const handleDeleteCustomPreset = (presetId: string) => {
    setCustomPresets((prev) => {
      const updated = prev.filter((p) => p.id !== presetId);
      persistCustomPresets(updated);
      return updated;
    });
    if (activePresetId === presetId) {
      setActivePresetId('custom');
    }
    showToast(copy.toasts.customPresetDeleted);
  };

  const handleToggleRecord = async () => {
    if (isRecording && captureRef.current) {
      const file = await captureRef.current.stop();
      captureRef.current = null;
      if (recordTimerRef.current !== null) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setIsRecording(false);
      setRecordingSeconds(0);
      if (file) {
        await handleUploadMedia('primary', file);
        showToast(copy.toasts.captureAttached);
      }
      return;
    }

    if (!isScreenCaptureSupported()) {
      showToast(copy.toasts.captureUnsupported, 'error');
      return;
    }

    try {
      setRecordingSeconds(0);
      const active = await startScreenCapture((autoFile) => {
        captureRef.current = null;
        if (recordTimerRef.current !== null) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        setRecordingSeconds(0);
        if (autoFile) {
          void handleUploadMedia('primary', autoFile);
          showToast(copy.toasts.captureAttached);
        }
      });
      captureRef.current = active;
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      showToast(copy.toasts.captureFailed, 'error');
      setIsRecording(false);
    }
  };

  const handleAddKeyframe = () => {
    pushUndoSnapshot();
    const liveTime = engineRef.current?.getNormalizedTime() ?? normalizedTime;
    setNormalizedTime(liveTime);
    const pose = sampleTimeline(keyframes, liveTime);
    const cam = engineRef.current?.captureCameraState();
    const nextKf: Keyframe = {
      id: `kf-${Date.now()}`,
      time: Number(liveTime.toFixed(3)),
      cameraPos: cam?.cameraPos ?? {
        x: pose.cameraPos.x,
        y: pose.cameraPos.y,
        z: pose.cameraPos.z,
      },
      cameraTarget: cam?.cameraTarget ?? {
        x: pose.cameraTarget.x,
        y: pose.cameraTarget.y,
        z: pose.cameraTarget.z,
      },
      fov: cam?.fov ?? pose.fov,
      devicePos: { x: pose.devicePos.x, y: pose.devicePos.y, z: pose.devicePos.z },
      deviceRot: quatToEulerDeg(pose.deviceQuat),
      lidAngle: pose.lidAngle,
      duoSpread: pose.duoSpread,
      easing: 'cinemaGlide',
    };
    setKeyframes((prev) => sortKeyframes([...prev, nextKf]));
    setSelectedKeyframeId(nextKf.id);
    setActivePresetId('custom');
    showToast(copy.toasts.keyframeAdded);
  };

  const handleUpdateKeyframeCamera = () => {
    const cam = engineRef.current?.captureCameraState();
    if (!cam) return;
    const targetId = selectedKeyframeId ?? keyframes[keyframes.length - 1]?.id;
    if (!targetId) return;
    pushUndoSnapshot();
    setKeyframes((prev) =>
      prev.map((k) =>
        k.id === targetId
          ? {
              ...k,
              cameraPos: cam.cameraPos,
              cameraTarget: cam.cameraTarget,
              fov: cam.fov,
            }
          : k
      )
    );
    setManualCameraActive(false);
    setActivePresetId('custom');
    showToast(copy.toasts.keyframeUpdated);
  };

  const handleDeleteKeyframe = () => {
    if (keyframes.length <= 2 || !selectedKeyframeId) {
      showToast(copy.toasts.keyframeMinGuard, 'error');
      return;
    }
    pushUndoSnapshot();
    const remaining = keyframes.filter((k) => k.id !== selectedKeyframeId);
    setKeyframes(remaining);
    setSelectedKeyframeId(remaining[0]?.id ?? null);
    setActivePresetId('custom');
  };

  const handleLidAnglePreview = (deg: number) => {
    setIsPlaying(false);
    engineRef.current?.previewLidAngle(deg);
    const targetId = selectedKeyframeId ?? keyframes[keyframes.length - 1]?.id;
    if (targetId) {
      setKeyframes((prev) => prev.map((k) => (k.id === targetId ? { ...k, lidAngle: deg } : k)));
    }
  };

  const handleUpdateSelectedPose = (patch: Partial<Keyframe>) => {
    const targetId = selectedKeyframeId ?? keyframes[keyframes.length - 1]?.id;
    if (!targetId) return;
    setIsPlaying(false);
    setActivePresetId('custom');
    setKeyframes((prev) =>
      prev.map((k) => {
        if (k.id !== targetId) return k;
        const updated = { ...k, ...patch };
        setNormalizedTime(updated.time);
        engineRef.current?.setNormalizedTime(updated.time);
        return updated;
      })
    );
  };

  const handleSaveProject = () => {
    const snap = createSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scene-${snap.device}-${Date.now()}.mockstage.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(copy.toasts.projectSaved);
  };

  const handleLoadProject = async (file: File) => {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isValidProjectSnapshot(parsed)) {
        showToast(copy.toasts.projectInvalid, 'error');
        return;
      }
      pushUndoSnapshot();
      applySnapshot(parsed);
      setNormalizedTime(0);
      engineRef.current?.setNormalizedTime(0);
      showToast(copy.toasts.projectLoaded);
    } catch {
      showToast(copy.toasts.projectInvalid, 'error');
    }
  };

  const selectedKeyframe =
    keyframes.find((k) => k.id === selectedKeyframeId) ?? keyframes[keyframes.length - 1] ?? null;

  return (
    <div ref={rootRef} tabIndex={-1} className="flex flex-col h-dvh w-full overflow-hidden outline-none">
      <TopBar
        copy={copy}
        language={language}
        theme={theme}
        device={device}
        aspectRatio={aspectRatio}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        onDeviceChange={(d) => {
          pushUndoSnapshot();
          setDevice(d);
        }}
        onAspectChange={(a) => {
          pushUndoSnapshot();
          setAspectRatio(a);
        }}
        onUploadFile={(file) => void handleUploadMedia('primary', file)}
        onToggleRecord={() => void handleToggleRecord()}
        onSaveProject={handleSaveProject}
        onLoadProject={(file) => void handleLoadProject(file)}
        onOpenExport={() => {
          if (engineRef.current) {
            setNormalizedTime(engineRef.current.getNormalizedTime());
          }
          setIsPlaying(false);
          setExportOpen(true);
        }}
        onToggleLanguage={onToggleLanguage}
        onToggleTheme={onToggleTheme}
        onReturnHome={onReturnHome}
      />

      {/* Desktop 3-column studio grid + mobile pane adaptation */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)_296px]">
        <div className={`${mobilePane === 'presets' ? 'block' : 'hidden'} lg:block min-h-0 h-full`}>
          <PresetRail
            copy={copy}
            activePresetId={activePresetId}
            customPresets={customPresets}
            durationSec={durationSec}
            device={device}
            finish={finish}
            deviceOptions={deviceOptions}
            currentLidAngle={selectedKeyframe?.lidAngle ?? 108}
            onSelectPreset={handleSelectPreset}
            onSelectCustomPreset={handleSelectCustomPreset}
            onStartNewCustomMove={handleStartNewCustomMove}
            onSaveCustomPreset={handleSaveCustomPreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
            onSelectFinish={(f) => {
              pushUndoSnapshot();
              setFinish(f);
            }}
            onLidAnglePreview={handleLidAnglePreview}
            onToggleDynamicIsland={(v) =>
              setDeviceOptions((prev) => ({ ...prev, dynamicIsland: v }))
            }
            onToggleTrafficLights={(v) =>
              setDeviceOptions((prev) => ({ ...prev, trafficLights: v }))
            }
          />
        </div>

        <div
          className={`${
            mobilePane === 'stage' || mobilePane === 'timeline' ? 'flex' : 'hidden'
          } lg:flex flex-col min-h-0 min-w-0 h-full`}
        >
          <div className={`${mobilePane === 'timeline' ? 'h-48' : 'flex-1'} lg:flex-1 min-h-0`}>
            <ViewportStage
              copy={copy}
              canvasRef={canvasRef}
              aspectRatio={aspectRatio}
              background={background}
              manualCameraActive={manualCameraActive}
              isCustomMode={isCustomMode}
              isMotionRecording={isMotionRecording}
              autoKeyEnabled={autoKeyEnabled}
              durationSec={durationSec}
              isRecording={isRecording}
              recordingSeconds={recordingSeconds}
              onResetCamera={() => {
                setManualCameraActive(false);
                engineRef.current?.resetOrbitToTimeline();
              }}
              onToggleMotionRecord={handleToggleMotionRecord}
              onToggleAutoKey={() => setAutoKeyEnabled((v) => !v)}
              onDropMediaFile={(file) => void handleUploadMedia('primary', file)}
              onResizeStage={handleStageResize}
            />
          </div>

          <div className={`${mobilePane === 'stage' ? 'hidden' : 'block'} lg:block shrink-0`}>
            <TimelineBar
              copy={copy}
              isPlaying={isPlaying}
              loop={loop}
              durationSec={durationSec}
              normalizedTime={normalizedTime}
              subscribeTime={subscribeTime}
              keyframes={keyframes}
              selectedKeyframeId={selectedKeyframeId}
              canUndo={undoStack.length > 0}
              canRedo={redoStack.length > 0}
              onTogglePlay={() => {
                if (engineRef.current?.isRecordingMotion()) {
                  engineRef.current.stopMotionRecording(false);
                  return;
                }
                engineRef.current?.flushPendingCameraCommit();
                setIsPlaying((p) => {
                  const next = !p;
                  if (next) {
                    setManualCameraActive(false);
                  } else if (engineRef.current) {
                    setNormalizedTime(engineRef.current.getNormalizedTime());
                  }
                  return next;
                });
              }}
              onToggleLoop={() => setLoop((l) => !l)}
              onJumpStart={() => {
                engineRef.current?.flushPendingCameraCommit();
                setIsPlaying(false);
                setManualCameraActive(false);
                setNormalizedTime(0);
                engineRef.current?.setNormalizedTime(0);
              }}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onScrub={(t) => {
                engineRef.current?.flushPendingCameraCommit();
                setIsPlaying(false);
                setManualCameraActive(false);
                setNormalizedTime(t);
                engineRef.current?.setNormalizedTime(t);
              }}
              onDurationChange={(sec) => {
                pushUndoSnapshot();
                setDurationSec(sec);
              }}
              onSelectKeyframe={setSelectedKeyframeId}
              onMoveKeyframe={(id, t) => {
                setActivePresetId('custom');
                setKeyframes((prev) =>
                  sortKeyframes(prev.map((k) => (k.id === id ? { ...k, time: t } : k)))
                );
              }}
              onEasingChange={(id, easing: EasingType) => {
                pushUndoSnapshot();
                setActivePresetId('custom');
                setKeyframes((prev) =>
                  prev.map((k) => (k.id === id ? { ...k, easing } : k))
                );
              }}
              onAddKeyframe={handleAddKeyframe}
              onUpdateKeyframeCamera={handleUpdateKeyframeCamera}
              onDeleteKeyframe={handleDeleteKeyframe}
            />
          </div>
        </div>

        <div
          className={`${mobilePane === 'inspector' ? 'block' : 'hidden'} lg:block min-h-0 h-full`}
        >
          <InspectorPanel
            copy={copy}
            device={device}
            aspectRatio={aspectRatio}
            aaMode={aaMode}
            fitMode={fitMode}
            background={background}
            lighting={lighting}
            backdropText={backdropText}
            primaryMedia={primaryMedia}
            secondaryMedia={secondaryMedia}
            selectedKeyframe={selectedKeyframe}
            onAspectChange={(a) => {
              pushUndoSnapshot();
              setAspectRatio(a);
            }}
            onAaModeChange={(mode) => {
              pushUndoSnapshot();
              setAaMode(mode);
            }}
            onFitModeChange={setFitMode}
            onUploadMedia={(slot, file) => void handleUploadMedia(slot, file)}
            onResetSample={(slot) => {
              engineRef.current?.clearMediaSlot(slot);
              if (slot === 'primary') setPrimaryMedia(null);
              else setSecondaryMedia(null);
            }}
            onTrimVideo={(start, end) => {
              const updated = engineRef.current?.setMediaTrim('primary', start, end);
              if (updated) setPrimaryMedia(updated);
            }}
            onUpdatePose={handleUpdateSelectedPose}
            onBackgroundChange={(bg) => {
              pushUndoSnapshot();
              setBackground(bg);
            }}
            onLightingChange={setLighting}
            onBackdropTextChange={setBackdropText}
          />
        </div>
      </div>

      {/* Mobile bottom switcher (< 1024px) */}
      <nav
        aria-label="Mobile workspace tabs"
        className="lg:hidden grid grid-cols-4 border-t shrink-0"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {(['stage', 'presets', 'timeline', 'inspector'] as MobilePane[]).map((pane) => {
          const active = mobilePane === pane;
          return (
            <button
              key={pane}
              type="button"
              onClick={() => setMobilePane(pane)}
              className="ui-transition py-2.5 px-2 font-medium cursor-pointer"
              style={{
                fontSize: 'var(--text-sm)',
                backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                color: active ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {copy.mobileTabs[pane]}
            </button>
          );
        })}
      </nav>

      {/* Native <dialog> Export Studio */}
      <ExportDialog
        open={exportOpen}
        copy={copy}
        engine={engineRef.current}
        aspectRatio={aspectRatio}
        background={background}
        currentNormalizedTime={normalizedTime}
        onClose={() => setExportOpen(false)}
        onSuccessToast={(msg) => showToast(msg, 'info')}
        onErrorToast={(msg) => showToast(msg, 'error')}
      />

      {/* Live region status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg border font-medium shadow-lg z-50"
          style={{
            fontSize: 'var(--text-sm)',
            backgroundColor: toast.tone === 'error' ? 'var(--danger-soft)' : 'var(--bg-elevated)',
            borderColor: toast.tone === 'error' ? 'var(--danger)' : 'var(--border-strong)',
            color: toast.tone === 'error' ? 'var(--danger)' : 'var(--text-primary)',
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export function App() {
  const [view, setView] = useState<'landing' | 'studio'>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/studio' ? 'studio' : 'landing'
  );
  const [language, setLanguage] = useState<Language>(detectInitialLanguage);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [launchSeed, setLaunchSeed] = useState<StudioLaunchSeed | undefined>(undefined);

  const landingRootRef = useRef<HTMLDivElement>(null);
  const studioRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', theme);
    }
    try {
      localStorage.setItem('mockstage-color-scheme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      const nextView = window.location.pathname === '/studio' ? 'studio' : 'landing';
      setView(nextView);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateView = useCallback(
    (nextView: 'landing' | 'studio', seed?: StudioLaunchSeed) => {
      const targetPath = nextView === 'studio' ? '/studio' : '/';
      if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }

      const commit = () => {
        if (nextView === 'studio') {
          setLaunchSeed(seed);
        }
        setView(nextView);
      };

      const focusTarget = () => {
        if (typeof window !== 'undefined') {
          window.scrollTo(0, 0);
        }
        if (nextView === 'studio') {
          studioRootRef.current?.focus();
        } else {
          landingRootRef.current?.focus();
        }
      };

      const startVt = (document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      }).startViewTransition;

      if (typeof startVt === 'function') {
        const transition = startVt.call(document, () => {
          flushSync(commit);
        });
        transition.finished.finally(focusTarget);
      } else {
        commit();
        window.requestAnimationFrame(focusTarget);
      }
    },
    []
  );

  if (view === 'landing') {
    return (
      <LandingPage
        copy={COPY[language]}
        language={language}
        theme={theme}
        containerRef={landingRootRef}
        onEnterStudio={(seed) => navigateView('studio', seed)}
        onToggleLanguage={() => setLanguage((l) => (l === 'zh' ? 'en' : 'zh'))}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
    );
  }

  return (
    <StudioWorkspace
      language={language}
      theme={theme}
      launchSeed={launchSeed}
      rootRef={studioRootRef}
      onToggleLanguage={() => setLanguage((l) => (l === 'zh' ? 'en' : 'zh'))}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      onReturnHome={() => navigateView('landing')}
    />
  );
}
