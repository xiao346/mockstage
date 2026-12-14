import * as THREE from 'three';

export type DeviceType = 'laptop' | 'phone' | 'display' | 'tablet' | 'glass' | 'duo';

export type DeviceFinish = 'titanium' | 'obsidian' | 'silver' | 'white';

export type AspectRatioId = '16:9' | '9:16' | '1:1' | '4:5';

export type TextureFitMode = 'fill' | 'contain' | 'smart-fill';

export type EasingType =
  | 'expoOut'
  | 'cinemaGlide'
  | 'speedRamp'
  | 'easeOutCubic'
  | 'easeInOutQuint'
  | 'spring'
  | 'linear';

export type AntiAliasMode = 'ultra' | 'standard';

export type BackgroundStyleId =
  | 'obsidian-glow'
  | 'studio-slate'
  | 'midnight-indigo'
  | 'arctic-silver'
  | 'warm-ivory'
  | 'cobalt-dusk'
  | 'transparent';

export type RimTone = 'cool' | 'warm' | 'neutral' | 'violet';

export type Language = 'zh' | 'en';

export type ThemeMode = 'dark' | 'light';

export type ExportFormat = 'mp4' | 'webm' | 'png' | 'gif';

export type ResolutionTier = '1080p' | '2k' | '4k';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface EulerDeg {
  x: number;
  y: number;
  z: number;
}

export interface Keyframe {
  id: string;
  /** Normalized timeline time in [0, 1] */
  time: number;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  fov: number;
  /** Subtle cinema camera roll angle in degrees (defaults to 0) */
  cameraRoll?: number;
  devicePos: Vec3Tuple;
  /** Euler degrees converted strictly to Quaternion before slerp */
  deviceRot: EulerDeg;
  /** Laptop lid angle in degrees [0, 135] */
  lidAngle: number;
  /** Duo spread factor in [0, 1] */
  duoSpread: number;
  /** Easing curve applied to the segment ending at this keyframe */
  easing: EasingType;
}

export interface CustomPreset {
  id: string;
  name: string;
  durationSec: number;
  loop: boolean;
  keyframes: Keyframe[];
  createdAt: number;
}

export interface PoseState {
  cameraPos: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  fov: number;
  cameraRoll: number;
  devicePos: THREE.Vector3;
  deviceQuat: THREE.Quaternion;
  lidAngle: number;
  duoSpread: number;
}

export interface LightingSettings {
  keyAzimuth: number;
  keyElevation: number;
  keyIntensity: number;
  rimTone: RimTone;
  rimIntensity: number;
  envIntensity: number;
  shadowOpacity: number;
  shadowSoftness: number;
  screenBrightness: number;
}

export interface BackdropTextSettings {
  enabled: boolean;
  headline: string;
  subline: string;
  color: string;
  opacity: number;
  scale: number;
  yOffset: number;
}

export interface DeviceOptions {
  dynamicIsland: boolean;
  trafficLights: boolean;
}

export interface MediaSlotInfo {
  kind: 'sample' | 'image' | 'video';
  name: string;
  width: number;
  height: number;
  durationSec?: number;
  trimStartSec?: number;
  trimEndSec?: number;
}

export interface ProjectSnapshot {
  version: 2;
  device: DeviceType;
  finish: DeviceFinish;
  aspectRatio: AspectRatioId;
  background: BackgroundStyleId;
  fitMode: TextureFitMode;
  aaMode?: AntiAliasMode;
  durationSec: number;
  loop: boolean;
  activePresetId: string;
  keyframes: Keyframe[];
  selectedKeyframeId: string | null;
  lighting: LightingSettings;
  backdropText: BackdropTextSettings;
  deviceOptions: DeviceOptions;
}

export interface ExportConfig {
  format: ExportFormat;
  resolution: ResolutionTier;
  gifWidth: 480 | 640 | 800;
  fps: 15 | 24 | 30 | 60;
  bitrateMbps: 8 | 16 | 24;
  transparent: boolean;
  motionBlur: boolean;
  posterTime: number;
}

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'encoding' | 'done';
  progress: number;
  currentFrame: number;
  totalFrames: number;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
}

export function getAspectDimensions(aspect: AspectRatioId): { w: number; h: number } {
  switch (aspect) {
    case '16:9':
      return { w: 16, h: 9 };
    case '9:16':
      return { w: 9, h: 16 };
    case '1:1':
      return { w: 1, h: 1 };
    case '4:5':
      return { w: 4, h: 5 };
  }
}

export function getExportDimensions(
  aspect: AspectRatioId,
  tier: ResolutionTier | number
): { width: number; height: number } {
  const { w, h } = getAspectDimensions(aspect);
  const ratio = w / h;

  let longOrWidth = 1920;
  if (typeof tier === 'number') {
    longOrWidth = tier;
    const width = Math.max(2, Math.round(longOrWidth / 2) * 2);
    const height = Math.max(2, Math.round(width / ratio / 2) * 2);
    return { width, height };
  }

  switch (tier) {
    case '1080p':
      longOrWidth = 1920;
      break;
    case '2k':
      longOrWidth = 2560;
      break;
    case '4k':
      longOrWidth = 3840;
      break;
  }

  if (ratio >= 1) {
    const width = Math.round(longOrWidth / 2) * 2;
    const height = Math.round(width / ratio / 2) * 2;
    return { width, height };
  }

  const height = Math.round(longOrWidth / 2) * 2;
  const width = Math.round((height * ratio) / 2) * 2;
  return { width, height };
}

export const DEFAULT_LIGHTING: LightingSettings = {
  keyAzimuth: 38,
  keyElevation: 52,
  keyIntensity: 2.35,
  rimTone: 'cool',
  rimIntensity: 1.5,
  envIntensity: 1.25,
  shadowOpacity: 0.42,
  shadowSoftness: 0.65,
  screenBrightness: 1.0,
};

export const DEFAULT_BACKDROP_TEXT: BackdropTextSettings = {
  enabled: false,
  headline: 'SHIP FASTER',
  subline: 'Crafted in browser · 60fps 3D Studio',
  color: '#e8eefc',
  opacity: 0.24,
  scale: 1.0,
  yOffset: 0.25,
};

export const DEFAULT_DEVICE_OPTIONS: DeviceOptions = {
  dynamicIsland: true,
  trafficLights: true,
};
