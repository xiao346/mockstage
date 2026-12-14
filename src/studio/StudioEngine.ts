import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildDisplay, DisplayHandle } from './devices/buildDisplay';
import { buildDuo, DuoHandle } from './devices/buildDuo';
import { buildGlassWindow, GlassWindowHandle } from './devices/buildGlassWindow';
import { buildLaptop, LaptopHandle } from './devices/buildLaptop';
import { buildPhone, PhoneHandle } from './devices/buildPhone';
import { buildTablet, TabletHandle } from './devices/buildTablet';
import { disposeMaterial, disposeObject3D, disposeTexture } from './dispose';
import {
  AntiAliasMode,
  BackdropTextSettings,
  BackgroundStyleId,
  DeviceFinish,
  DeviceOptions,
  DeviceType,
  Keyframe,
  LightingSettings,
  MediaSlotInfo,
  RimTone,
  TextureFitMode,
  Vec3Tuple,
} from './schema';
import {
  RecordedCameraSample,
  buildRecordedCameraKeyframes,
  quatToEulerDeg,
  sampleTimeline,
} from './animation/interpolator';
import { MediaTextureSlot } from './textures/mediaTexture';
import { SampleScreenController } from './textures/sampleScreens';

type ActiveDeviceHandle =
  | { kind: 'laptop'; handle: LaptopHandle }
  | { kind: 'phone'; handle: PhoneHandle }
  | { kind: 'display'; handle: DisplayHandle }
  | { kind: 'tablet'; handle: TabletHandle }
  | { kind: 'glass'; handle: GlassWindowHandle }
  | { kind: 'duo'; handle: DuoHandle };

declare global {
  interface Window {
    __mockstageDebug?: {
      getMemoryInfo: () => { geometries: number; textures: number };
      getActiveDevice: () => DeviceType;
      getNormalizedTime: () => number;
      getScreenNdcBounds: () => {
        minX: number;
        maxX: number;
        minY: number;
        maxY: number;
        allInside: boolean;
      };
      getFpsStats: () => {
        fps: number;
        avgMs: number;
        p95Ms: number;
        maxMs: number;
        samples: number;
      };
      getCameraDistance: () => number;
      startMotionRecording: () => void;
      stopMotionRecording: () => void;
      resetFpsStats: () => void;
    };
  }
}

const DEVICE_BOUNDS: Record<
  DeviceType,
  { halfW: number; halfH: number; halfD: number; floorY: number }
> = {
  laptop: { halfW: 1.85, halfH: 1.45, halfD: 1.35, floorY: -1.04 },
  phone: { halfW: 0.92, halfH: 1.56, halfD: 0.45, floorY: -1.52 },
  display: { halfW: 2.02, halfH: 1.48, halfD: 0.72, floorY: -1.26 },
  tablet: { halfW: 1.78, halfH: 1.38, halfD: 0.45, floorY: -1.26 },
  glass: { halfW: 1.92, halfH: 1.35, halfD: 0.45, floorY: -1.28 },
  duo: { halfW: 2.75, halfH: 1.5, halfD: 1.45, floorY: -1.3 },
};

const RIM_TONE_HEX: Record<RimTone, number> = {
  cool: 0x7cb8ff,
  warm: 0xffb878,
  neutral: 0xe6ecf5,
  violet: 0xa68dff,
};

function createSoftContactTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 14, 256, 256, 250);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
    grad.addColorStop(0.35, 'rgba(0, 0, 0, 0.45)');
    grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSoftboxTexture(coreHex: string, edgeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
    grad.addColorStop(0, coreHex);
    grad.addColorStop(0.55, coreHex);
    grad.addColorStop(1, edgeHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStudioBackgroundTexture(styleId: BackgroundStyleId): THREE.CanvasTexture | null {
  if (styleId === 'transparent') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const specs: Record<
      Exclude<BackgroundStyleId, 'transparent'>,
      { c0: string; c1: string; glow: string }
    > = {
      'obsidian-glow': {
        c0: '#0a0c11',
        c1: '#151924',
        glow: 'rgba(82, 148, 255, 0.17)',
      },
      'studio-slate': {
        c0: '#161a22',
        c1: '#232936',
        glow: 'rgba(180, 200, 232, 0.14)',
      },
      'midnight-indigo': {
        c0: '#090d1a',
        c1: '#141e3b',
        glow: 'rgba(92, 128, 255, 0.22)',
      },
      'arctic-silver': {
        c0: '#d7dce6',
        c1: '#eef1f6',
        glow: 'rgba(255, 255, 255, 0.65)',
      },
      'warm-ivory': {
        c0: '#dcd6cd',
        c1: '#f4efe8',
        glow: 'rgba(255, 248, 236, 0.72)',
      },
      'cobalt-dusk': {
        c0: '#0e1320',
        c1: '#1e2c48',
        glow: 'rgba(64, 152, 255, 0.24)',
      },
    };

    const s = specs[styleId];
    const linear = ctx.createLinearGradient(0, 0, 0, 1024);
    linear.addColorStop(0, s.c0);
    linear.addColorStop(1, s.c1);
    ctx.fillStyle = linear;
    ctx.fillRect(0, 0, 1024, 1024);

    const radial = ctx.createRadialGradient(512, 430, 30, 512, 430, 560);
    radial.addColorStop(0, s.glow);
    radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 1024, 1024);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildBackdropTextTexture(settings: BackdropTextSettings): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const headline = settings.headline.trim() || 'MOCKSTAGE';
    const subline = settings.subline.trim();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = settings.color;

    let fontSize = 230;
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const measured = ctx.measureText(headline).width;
    if (measured > 1860) {
      fontSize = Math.max(88, Math.floor((fontSize * 1860) / measured));
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    }

    ctx.fillText(headline, 1024, subline ? 445 : 512);

    if (subline) {
      ctx.globalAlpha = 0.72;
      ctx.font = '500 54px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(subline, 1024, 620);
      ctx.globalAlpha = 1;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface EngineCallbacks {
  onTimeUpdate: (normalizedTime: number) => void;
  onManualOrbit: () => void;
  onCameraCommit?: (cam: {
    cameraPos: Vec3Tuple;
    cameraTarget: Vec3Tuple;
    fov: number;
    time: number;
  }) => void;
  onMotionRecordFinish?: (keyframes: Keyframe[], recordedDurationSec: number) => void;
}

export class StudioEngine {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;

  private callbacks: EngineCallbacks;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private backgroundTexture: THREE.Texture | null = null;
  private backdropTextTexture: THREE.CanvasTexture | null = null;

  private deviceContainer = new THREE.Group();
  private activeDevice: ActiveDeviceHandle | null = null;
  private currentDeviceType: DeviceType = 'laptop';
  private currentFinish: DeviceFinish = 'titanium';
  private currentDeviceOptions: DeviceOptions = { dynamicIsland: true, trafficLights: true };
  private currentScreenBrightness = 1.0;
  private aaMode: AntiAliasMode = 'ultra';

  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;
  private contactShadowMesh: THREE.Mesh;
  private shadowCatcherMesh: THREE.Mesh;
  private backdropTextMesh: THREE.Mesh;

  private sampleScreens: SampleScreenController;
  readonly primarySlot: MediaTextureSlot;
  readonly secondarySlot: MediaTextureSlot;

  private bleedProbeCanvas: HTMLCanvasElement;
  private bleedProbeCtx: CanvasRenderingContext2D | null;
  private bleedColor = new THREE.Color(0x5294ff);
  private lastBleedSampleMs = 0;

  private keyframes: Keyframe[] = [];
  private durationSec = 5;
  private loop = true;
  private isPlaying = true;
  private normalizedTime = 0;
  private manualCameraOverride = false;
  private isDisposed = false;
  private isOfflineMode = false;
  private rafId = 0;
  private lastFrameMs = 0;
  private timelineSafeScale = 1.0;
  private timeListeners = new Set<(normalizedTime: number) => void>();
  private frameTimesMs: number[] = [];
  private lastFpsSampleMs = 0;
  private autoSafeFraming = true;
  private isMotionRecording = false;
  private motionRecordStartMs = 0;
  private motionRecordLastSampleMs = 0;
  private motionRecordSamples: RecordedCameraSample[] = [];
  private cameraCommitTimer: number | null = null;
  private pendingCameraCommit = false;

  private _rollForward = new THREE.Vector3();
  private _rollQuat = new THREE.Quaternion();
  private _scaledRay = new THREE.Vector3();

  private savedWidth = 1280;
  private savedHeight = 720;
  private savedPixelRatio = 1;
  private savedWasPlaying = false;
  private savedManualOverride = false;
  private savedBackgroundId: BackgroundStyleId = 'obsidian-glow';

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.bleedProbeCanvas = document.createElement('canvas');
    this.bleedProbeCanvas.width = 8;
    this.bleedProbeCanvas.height = 8;
    this.bleedProbeCtx = this.bleedProbeCanvas.getContext('2d', { willReadFrequently: true });

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(this.computeLivePixelRatio());

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.08, 100);
    this.camera.position.set(0, 1.35, 5.2);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.minDistance = 0.95;
    this.controls.maxDistance = 36.0;
    this.controls.minPolarAngle = 0.05;
    this.controls.maxPolarAngle = Math.PI * 0.96;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.rotateSpeed = 0.9;
    this.controls.zoomSpeed = 1.15;
    this.controls.panSpeed = 0.85;
    this.controls.addEventListener('start', () => {
      if (this.isOfflineMode) return;
      if (this.isMotionRecording) {
        this.camera.up.set(0, 1, 0);
        return;
      }
      this.manualCameraOverride = true;
      this.isPlaying = false;
      this.camera.up.set(0, 1, 0);
      this.callbacks.onManualOrbit();
    });
    this.controls.addEventListener('change', () => {
      if (!this.manualCameraOverride || this.isMotionRecording || this.isOfflineMode) return;
      this.pendingCameraCommit = true;
      if (this.cameraCommitTimer !== null) {
        window.clearTimeout(this.cameraCommitTimer);
      }
      this.cameraCommitTimer = window.setTimeout(() => {
        this.flushPendingCameraCommit();
      }, 180);
    });

    this.envRenderTarget = this.bakeSoftboxEnvironment();
    this.scene.environment = this.envRenderTarget.texture;

    this.fillLight = new THREE.HemisphereLight(0xeef3ff, 0x161a24, 0.68);
    this.scene.add(this.fillLight);

    this.keyLight = new THREE.DirectionalLight(0xfffcf5, 2.35);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    this.keyLight.shadow.camera.left = -4.5;
    this.keyLight.shadow.camera.right = 4.5;
    this.keyLight.shadow.camera.top = 4.5;
    this.keyLight.shadow.camera.bottom = -4.5;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(RIM_TONE_HEX.cool, 1.5);
    this.rimLight.position.set(-4.5, 2.6, -4.8);
    this.scene.add(this.rimLight);

    const contactGeo = new THREE.PlaneGeometry(7.2, 5.2);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: createSoftContactTexture(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.contactShadowMesh = new THREE.Mesh(contactGeo, contactMat);
    this.contactShadowMesh.position.y = -1.16;
    this.scene.add(this.contactShadowMesh);

    const catcherGeo = new THREE.PlaneGeometry(14, 14);
    catcherGeo.rotateX(-Math.PI / 2);
    const catcherMat = new THREE.ShadowMaterial({ opacity: 0.24 });
    this.shadowCatcherMesh = new THREE.Mesh(catcherGeo, catcherMat);
    this.shadowCatcherMesh.position.y = -1.165;
    this.shadowCatcherMesh.receiveShadow = true;
    this.scene.add(this.shadowCatcherMesh);

    const backdropGeo = new THREE.PlaneGeometry(9.6, 4.8);
    const backdropMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      toneMapped: false,
    });
    this.backdropTextMesh = new THREE.Mesh(backdropGeo, backdropMat);
    this.backdropTextMesh.position.set(0, 0.25, -2.45);
    this.backdropTextMesh.visible = false;
    this.scene.add(this.backdropTextMesh);

    this.scene.add(this.deviceContainer);

    const maxAniso = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
    this.sampleScreens = new SampleScreenController(maxAniso);
    this.primarySlot = new MediaTextureSlot(1440, 900, maxAniso);
    this.secondarySlot = new MediaTextureSlot(640, 1380, maxAniso);

    this.setBackground('obsidian-glow');

    window.__mockstageDebug = {
      getMemoryInfo: () => ({
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
      }),
      getActiveDevice: () => this.currentDeviceType,
      getNormalizedTime: () => this.normalizedTime,
      getScreenNdcBounds: () => this.computeScreenNdcBounds(),
      getFpsStats: () => this.getFpsStats(),
      getCameraDistance: () => Number(this.camera.position.distanceTo(this.controls.target).toFixed(3)),
      startMotionRecording: () => this.startMotionRecording(),
      stopMotionRecording: () => this.stopMotionRecording(false),
      resetFpsStats: () => {
        this.frameTimesMs = [];
        this.lastFpsSampleMs = 0;
      },
    };

    this.lastFrameMs = performance.now();
    this.startLoop();
  }

  private bakeSoftboxEnvironment(): THREE.WebGLRenderTarget {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b0e15);

    const addFeatheredSoftbox = (
      w: number,
      h: number,
      coreHex: string,
      edgeHex: string,
      intensity: number,
      pos: [number, number, number],
      lookAt: [number, number, number]
    ) => {
      const tex = createSoftboxTexture(coreHex, edgeHex);
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color(0xffffff).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...pos);
      mesh.lookAt(...lookAt);
      envScene.add(mesh);
    };

    // Broad overhead studio scrim softbox
    addFeatheredSoftbox(14, 9, '#ffffff', '#101622', 2.8, [0, 8.5, 1.2], [0, 0, 0]);
    // Tall left vertical key strip (creates clean metallic rail reflections)
    addFeatheredSoftbox(4.5, 11, '#fff6eb', '#161412', 3.1, [8.5, 3.2, 6.2], [0, 0, 0]);
    // Crisp cool right-rear rim strip
    addFeatheredSoftbox(3.5, 11, '#b6d4ff', '#0b1322', 2.7, [-8.5, 3.5, -5.0], [0, 0, 0]);
    // Rear upper chamfer kicker
    addFeatheredSoftbox(10, 3.5, '#dbe6ff', '#0d121d', 1.8, [0, 5.5, -8.0], [0, 0, 0]);
    // Subtle silver floor bounce reflector
    addFeatheredSoftbox(14, 14, '#323c52', '#0a0c10', 1.0, [0, -7.2, 0], [0, 0, 0]);

    const target = pmrem.fromScene(envScene, 0.035);
    disposeObject3D(envScene);
    pmrem.dispose();
    return target;
  }

  private getActivePrimaryTexture(): THREE.Texture {
    if (this.primarySlot.hasCustomMedia()) {
      return this.primarySlot.texture;
    }
    return this.currentDeviceType === 'phone'
      ? this.sampleScreens.mobileTexture
      : this.sampleScreens.desktopTexture;
  }

  private getActivePrimaryCanvas(): HTMLCanvasElement {
    if (this.primarySlot.hasCustomMedia()) {
      return this.primarySlot.getCanvas();
    }
    return this.currentDeviceType === 'phone'
      ? this.sampleScreens.mobileCanvas
      : this.sampleScreens.desktopCanvas;
  }

  private getActiveSecondaryTexture(): THREE.Texture {
    if (this.secondarySlot.hasCustomMedia()) {
      return this.secondarySlot.texture;
    }
    return this.sampleScreens.mobileTexture;
  }

  private getSkipTextureSet(): Set<THREE.Texture> {
    const set = new Set<THREE.Texture>();
    set.add(this.sampleScreens.desktopTexture);
    set.add(this.sampleScreens.mobileTexture);
    set.add(this.primarySlot.texture);
    set.add(this.secondarySlot.texture);
    set.add(this.envRenderTarget.texture);
    if (this.backgroundTexture) set.add(this.backgroundTexture);
    if (this.backdropTextTexture) set.add(this.backdropTextTexture);
    return set;
  }

  private updateScreenBleed(force = false): void {
    if (
      !this.activeDevice ||
      (this.activeDevice.kind !== 'laptop' && this.activeDevice.kind !== 'duo')
    ) {
      return;
    }

    if (!this.primarySlot.hasCustomMedia()) {
      this.bleedColor.setRGB(0.28, 0.52, 0.96);
      this.activeDevice.handle.setScreenBleed(this.bleedColor, this.currentScreenBrightness);
      return;
    }

    const isVideo = this.primarySlot.getInfo()?.kind === 'video';
    const now = performance.now();
    if (!force && (!isVideo || now - this.lastBleedSampleMs < 600)) {
      return;
    }
    this.lastBleedSampleMs = now;

    const ctx = this.bleedProbeCtx;
    if (ctx) {
      const src = this.getActivePrimaryCanvas();
      ctx.drawImage(src, 0, 0, 8, 8);
      const data = ctx.getImageData(0, 0, 8, 8).data;
      let r = 0;
      let g = 0;
      let b = 0;
      const count = 64;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
      }
      // Boost saturation/lift slightly so dark UI still casts crisp studio glow
      this.bleedColor.setRGB(
        Math.min(1, (r / count / 255) * 1.45 + 0.12),
        Math.min(1, (g / count / 255) * 1.45 + 0.14),
        Math.min(1, (b / count / 255) * 1.45 + 0.18)
      );
    }

    this.activeDevice.handle.setScreenBleed(this.bleedColor, this.currentScreenBrightness);
  }

  setDevice(device: DeviceType, finish: DeviceFinish, options: DeviceOptions): void {
    const needsRebuild =
      !this.activeDevice ||
      this.currentDeviceType !== device ||
      this.currentFinish !== finish;

    this.currentDeviceType = device;
    this.currentFinish = finish;
    this.currentDeviceOptions = options;

    if (needsRebuild) {
      disposeObject3D(this.deviceContainer, this.getSkipTextureSet());
      this.activeDevice = null;

      if (device === 'phone') {
        this.primarySlot.resizeCanvas(640, 1380);
      } else {
        this.primarySlot.resizeCanvas(1440, 900);
      }

      const primaryTex = this.getActivePrimaryTexture();
      const secondaryTex = this.getActiveSecondaryTexture();

      switch (device) {
        case 'laptop':
          this.activeDevice = {
            kind: 'laptop',
            handle: buildLaptop(finish, primaryTex),
          };
          break;
        case 'phone':
          this.activeDevice = {
            kind: 'phone',
            handle: buildPhone(finish, primaryTex),
          };
          break;
        case 'display':
          this.activeDevice = {
            kind: 'display',
            handle: buildDisplay(finish, primaryTex),
          };
          break;
        case 'tablet':
          this.activeDevice = {
            kind: 'tablet',
            handle: buildTablet(finish, primaryTex),
          };
          break;
        case 'glass':
          this.activeDevice = {
            kind: 'glass',
            handle: buildGlassWindow(finish, primaryTex),
          };
          break;
        case 'duo':
          this.activeDevice = {
            kind: 'duo',
            handle: buildDuo(finish, primaryTex, secondaryTex),
          };
          break;
      }

      this.deviceContainer.add(this.activeDevice.handle.group);
    }

    const bounds = DEVICE_BOUNDS[device];
    this.contactShadowMesh.position.y = bounds.floorY;
    this.shadowCatcherMesh.position.y = bounds.floorY - 0.005;

    this.applyDeviceOptions();
    this.activeDevice?.handle.setScreenBrightness(this.currentScreenBrightness);
    this.updateActiveSampleScreens(this.normalizedTime * this.durationSec, true);
    this.updateScreenBleed(true);
    this.recomputeTimelineSafeScale();
    this.applyPoseAtTime(this.normalizedTime, false);
  }

  private computeScreenNdcBounds(): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    allInside: boolean;
  } {
    if (!this.activeDevice) {
      return { minX: 0, maxX: 0, minY: 0, maxY: 0, allInside: true };
    }
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const meshes =
      this.activeDevice.kind === 'duo'
        ? [this.activeDevice.handle.primaryScreenMesh, this.activeDevice.handle.secondaryScreenMesh]
        : [this.activeDevice.handle.screenMesh];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const corner = new THREE.Vector3();

    for (const mesh of meshes) {
      mesh.geometry.computeBoundingBox();
      const bb = mesh.geometry.boundingBox;
      if (!bb) continue;
      const xs = [bb.min.x, bb.max.x];
      const ys = [bb.min.y, bb.max.y];
      const zs = [bb.min.z, bb.max.z];
      for (const x of xs) {
        for (const y of ys) {
          for (const z of zs) {
            corner.set(x, y, z).applyMatrix4(mesh.matrixWorld).project(this.camera);
            if (corner.x < minX) minX = corner.x;
            if (corner.x > maxX) maxX = corner.x;
            if (corner.y < minY) minY = corner.y;
            if (corner.y > maxY) maxY = corner.y;
          }
        }
      }
    }

    const allInside = minX >= -0.98 && maxX <= 0.98 && minY >= -0.98 && maxY <= 0.98;
    return {
      minX: Number(minX.toFixed(3)),
      maxX: Number(maxX.toFixed(3)),
      minY: Number(minY.toFixed(3)),
      maxY: Number(maxY.toFixed(3)),
      allInside,
    };
  }

  private applyDeviceOptions(): void {
    if (!this.activeDevice) return;
    if (this.activeDevice.kind === 'phone' || this.activeDevice.kind === 'duo') {
      this.activeDevice.handle.setDynamicIsland(this.currentDeviceOptions.dynamicIsland);
    } else if (this.activeDevice.kind === 'glass') {
      this.activeDevice.handle.setTrafficLights(this.currentDeviceOptions.trafficLights);
    }
  }

  refreshScreenMaterials(): void {
    if (!this.activeDevice) return;
    const primaryTex = this.getActivePrimaryTexture();
    const secondaryTex = this.getActiveSecondaryTexture();

    if (this.activeDevice.kind === 'duo') {
      this.activeDevice.handle.primaryScreenMaterial.map = primaryTex;
      this.activeDevice.handle.primaryScreenMaterial.needsUpdate = true;
      this.activeDevice.handle.secondaryScreenMaterial.map = secondaryTex;
      this.activeDevice.handle.secondaryScreenMaterial.needsUpdate = true;
    } else {
      this.activeDevice.handle.screenMaterial.map = primaryTex;
      this.activeDevice.handle.screenMaterial.needsUpdate = true;
    }
    this.updateScreenBleed(true);
  }

  async setMediaFile(slot: 'primary' | 'secondary', file: File): Promise<MediaSlotInfo> {
    const target = slot === 'primary' ? this.primarySlot : this.secondarySlot;
    const info = await target.loadFile(file);
    this.refreshScreenMaterials();
    return info;
  }

  setMediaTrim(slot: 'primary' | 'secondary', startSec: number, endSec: number): MediaSlotInfo | null {
    const target = slot === 'primary' ? this.primarySlot : this.secondarySlot;
    return target.setTrim(startSec, endSec);
  }

  clearMediaSlot(slot: 'primary' | 'secondary'): void {
    const target = slot === 'primary' ? this.primarySlot : this.secondarySlot;
    target.clearSourceOnly();
    this.refreshScreenMaterials();
  }

  setFitMode(mode: TextureFitMode): void {
    this.primarySlot.setFitMode(mode);
    this.secondarySlot.setFitMode(mode);
  }

  setBackground(styleId: BackgroundStyleId): void {
    this.savedBackgroundId = styleId;
    const oldTex = this.backgroundTexture;
    const nextTex = createStudioBackgroundTexture(styleId);
    this.backgroundTexture = nextTex;
    this.scene.background = nextTex;

    if (styleId === 'transparent') {
      this.renderer.setClearColor(0x000000, 0);
    } else {
      this.renderer.setClearColor(0x0b0c10, 1);
    }

    if (oldTex && oldTex !== nextTex) {
      disposeTexture(oldTex);
    }
  }

  setLighting(lighting: LightingSettings): void {
    this.currentScreenBrightness = lighting.screenBrightness;
    const az = THREE.MathUtils.degToRad(lighting.keyAzimuth);
    const el = THREE.MathUtils.degToRad(lighting.keyElevation);
    const radius = 8.5;
    this.keyLight.position.set(
      radius * Math.cos(el) * Math.sin(az),
      radius * Math.sin(el),
      radius * Math.cos(el) * Math.cos(az)
    );
    this.keyLight.intensity = lighting.keyIntensity;

    this.rimLight.color.setHex(RIM_TONE_HEX[lighting.rimTone]);
    this.rimLight.intensity = lighting.rimIntensity;

    this.scene.environmentIntensity = lighting.envIntensity;

    const contactMat = this.contactShadowMesh.material as THREE.MeshBasicMaterial;
    contactMat.opacity = lighting.shadowOpacity;
    const scaleBoost = 0.8 + lighting.shadowSoftness * 0.55;
    this.contactShadowMesh.scale.set(scaleBoost, 1, scaleBoost);

    const catcherMat = this.shadowCatcherMesh.material as THREE.ShadowMaterial;
    catcherMat.opacity = lighting.shadowOpacity * 0.55;

    if (this.activeDevice) {
      this.activeDevice.handle.setScreenBrightness(lighting.screenBrightness);
    }
    this.updateScreenBleed(true);
  }

  setBackdropText(settings: BackdropTextSettings): void {
    const oldTex = this.backdropTextTexture;
    const mat = this.backdropTextMesh.material as THREE.MeshBasicMaterial;

    if (!settings.enabled) {
      this.backdropTextMesh.visible = false;
      return;
    }

    const nextTex = buildBackdropTextTexture(settings);
    this.backdropTextTexture = nextTex;
    mat.map = nextTex;
    mat.opacity = THREE.MathUtils.clamp(settings.opacity, 0.04, 0.95);
    mat.needsUpdate = true;

    this.backdropTextMesh.scale.setScalar(THREE.MathUtils.clamp(settings.scale, 0.5, 1.8));
    this.backdropTextMesh.position.y = settings.yOffset;
    this.backdropTextMesh.visible = true;

    if (oldTex && oldTex !== nextTex) {
      disposeTexture(oldTex);
    }
  }

  setTimeline(keyframes: Keyframe[], durationSec: number, loop: boolean): void {
    this.keyframes = keyframes;
    this.durationSec = Math.max(1, durationSec);
    this.loop = loop;
    this.recomputeTimelineSafeScale();
    this.applyPoseAtTime(this.normalizedTime, this.manualCameraOverride);
  }

  setPlaying(playing: boolean): void {
    if (playing) {
      this.flushPendingCameraCommit();
    }
    this.isPlaying = playing;
    if (playing) {
      this.manualCameraOverride = false;
      this.lastFrameMs = performance.now();
      this.lastFpsSampleMs = 0;
    }
    this.primarySlot.setVideoPlaying(playing);
    this.secondarySlot.setVideoPlaying(playing);
  }

  setNormalizedTime(t: number): void {
    this.clearPendingCameraCommit();
    this.normalizedTime = THREE.MathUtils.clamp(t, 0, 1);
    this.manualCameraOverride = false;
    this.applyPoseAtTime(this.normalizedTime, false);
    this.notifyTimeListeners(this.normalizedTime);
  }

  setAutoSafeFraming(enabled: boolean): void {
    if (this.autoSafeFraming === enabled) return;
    this.autoSafeFraming = enabled;
    this.recomputeTimelineSafeScale();
    if (!this.isMotionRecording) {
      this.applyPoseAtTime(this.normalizedTime, this.manualCameraOverride);
    }
  }

  private clearPendingCameraCommit(): void {
    this.pendingCameraCommit = false;
    if (this.cameraCommitTimer !== null) {
      window.clearTimeout(this.cameraCommitTimer);
      this.cameraCommitTimer = null;
    }
  }

  flushPendingCameraCommit(): void {
    if (this.cameraCommitTimer !== null) {
      window.clearTimeout(this.cameraCommitTimer);
      this.cameraCommitTimer = null;
    }
    if (!this.pendingCameraCommit || this.isMotionRecording || this.isOfflineMode) {
      this.pendingCameraCommit = false;
      return;
    }
    this.pendingCameraCommit = false;
    const cam = this.captureCameraState();
    this.callbacks.onCameraCommit?.({
      ...cam,
      time: this.normalizedTime,
    });
  }

  startMotionRecording(): void {
    if (this.isOfflineMode) return;
    this.flushPendingCameraCommit();
    this.isPlaying = false;
    this.isMotionRecording = true;
    this.manualCameraOverride = true;
    this.controls.enabled = true;
    this.camera.up.set(0, 1, 0);

    this.normalizedTime = 0;
    const now = performance.now();
    this.motionRecordStartMs = now;
    this.motionRecordLastSampleMs = now;
    this.motionRecordSamples = [{ time: 0, ...this.captureCameraState() }];

    this.notifyTimeListeners(0);
    this.callbacks.onTimeUpdate(0);
  }

  stopMotionRecording(completedFull = false): void {
    if (!this.isMotionRecording) return;
    this.isMotionRecording = false;
    this.manualCameraOverride = false;
    this.clearPendingCameraCommit();

    const endProgress = completedFull ? 1 : THREE.MathUtils.clamp(this.normalizedTime, 0, 1);
    const lastSample = this.motionRecordSamples[this.motionRecordSamples.length - 1];
    if (!lastSample || endProgress - lastSample.time > 0.015) {
      this.motionRecordSamples.push({ time: endProgress, ...this.captureCameraState() });
    }

    const basePose = sampleTimeline(this.keyframes, 0);
    const recordedDurationSec = completedFull
      ? this.durationSec
      : Math.max(1.5, Number((endProgress * this.durationSec).toFixed(1)));

    const recordedKeyframes = buildRecordedCameraKeyframes(this.motionRecordSamples, {
      devicePos: {
        x: basePose.devicePos.x,
        y: basePose.devicePos.y,
        z: basePose.devicePos.z,
      },
      deviceRot: quatToEulerDeg(basePose.deviceQuat),
      lidAngle: basePose.lidAngle,
      duoSpread: basePose.duoSpread,
    });

    this.motionRecordSamples = [];
    this.callbacks.onMotionRecordFinish?.(recordedKeyframes, recordedDurationSec);
  }

  isRecordingMotion(): boolean {
    return this.isMotionRecording;
  }

  getNormalizedTime(): number {
    return this.normalizedTime;
  }

  subscribeTime(listener: (normalizedTime: number) => void): () => void {
    this.timeListeners.add(listener);
    return () => {
      this.timeListeners.delete(listener);
    };
  }

  private notifyTimeListeners(t: number): void {
    for (const listener of this.timeListeners) {
      listener(t);
    }
  }

  private updateActiveSampleScreens(elapsedSec: number, force = false): void {
    const primaryCustom = this.primarySlot.hasCustomMedia();
    const secondaryCustom = this.secondarySlot.hasCustomMedia();
    const desktopNeeded = !primaryCustom && this.currentDeviceType !== 'phone';
    const mobileNeeded =
      (this.currentDeviceType === 'phone' && !primaryCustom) ||
      (this.currentDeviceType === 'duo' && !secondaryCustom);
    if (!desktopNeeded && !mobileNeeded) return;
    this.sampleScreens.update(elapsedSec, force, {
      desktop: desktopNeeded,
      mobile: mobileNeeded,
    });
  }

  private getFpsStats(): {
    fps: number;
    avgMs: number;
    p95Ms: number;
    maxMs: number;
    samples: number;
  } {
    const n = this.frameTimesMs.length;
    if (n === 0) {
      return { fps: 0, avgMs: 0, p95Ms: 0, maxMs: 0, samples: 0 };
    }
    const sorted = [...this.frameTimesMs].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const avgMs = sum / n;
    const p95Ms = sorted[Math.min(n - 1, Math.floor(n * 0.95))];
    const maxMs = sorted[n - 1];
    const fps = avgMs > 0 ? Math.round((1000 / avgMs) * 10) / 10 : 0;
    return {
      fps,
      avgMs: Number(avgMs.toFixed(2)),
      p95Ms: Number(p95Ms.toFixed(2)),
      maxMs: Number(maxMs.toFixed(2)),
      samples: n,
    };
  }

  private computeLivePixelRatio(): number {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (this.aaMode === 'ultra') {
      return Math.min(Math.max(dpr, 1.5), 2.0);
    }
    return Math.min(dpr, 1.5);
  }

  setAntiAliasMode(mode: AntiAliasMode): void {
    this.aaMode = mode;
    if (!this.isOfflineMode) {
      this.renderer.setPixelRatio(this.computeLivePixelRatio());
      const cssW = this.canvas.clientWidth || this.savedWidth;
      const cssH = this.canvas.clientHeight || this.savedHeight;
      this.renderer.setSize(cssW, cssH, false);
    }
  }

  resetOrbitToTimeline(): void {
    this.clearPendingCameraCommit();
    this.manualCameraOverride = false;
    this.applyPoseAtTime(this.normalizedTime, false);
  }

  captureCameraState(): {
    cameraPos: { x: number; y: number; z: number };
    cameraTarget: { x: number; y: number; z: number };
    fov: number;
  } {
    return {
      cameraPos: {
        x: Number(this.camera.position.x.toFixed(3)),
        y: Number(this.camera.position.y.toFixed(3)),
        z: Number(this.camera.position.z.toFixed(3)),
      },
      cameraTarget: {
        x: Number(this.controls.target.x.toFixed(3)),
        y: Number(this.controls.target.y.toFixed(3)),
        z: Number(this.controls.target.z.toFixed(3)),
      },
      fov: Number(this.camera.fov.toFixed(1)),
    };
  }

  previewLidAngle(deg: number): void {
    if (this.activeDevice && (this.activeDevice.kind === 'laptop' || this.activeDevice.kind === 'duo')) {
      this.activeDevice.handle.setLidAngle(deg);
    }
  }

  /**
   * Precomputes a single constant distance multiplier across the entire timeline so
   * screen corners never clip outside ±0.88 NDC while keeping zero per-frame stalls
   * and 100% smooth C2 velocity.
   */
  private recomputeTimelineSafeScale(): void {
    if (
      !this.autoSafeFraming ||
      !this.activeDevice ||
      this.keyframes.length === 0 ||
      !(this.camera.aspect > 0)
    ) {
      this.timelineSafeScale = 1.0;
      return;
    }

    const ndcLimit = 0.88;
    const maxDist = this.controls.maxDistance;
    let candidateScale = 1.0;

    for (let pass = 0; pass < 2; pass++) {
      let maxNeeded = candidateScale;
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const pose = sampleTimeline(this.keyframes, u);

        this.deviceContainer.position.copy(pose.devicePos);
        this.deviceContainer.quaternion.copy(pose.deviceQuat);
        if (this.activeDevice.kind === 'laptop') {
          this.activeDevice.handle.setLidAngle(pose.lidAngle);
        } else if (this.activeDevice.kind === 'duo') {
          this.activeDevice.handle.setLidAngle(pose.lidAngle);
          this.activeDevice.handle.setDuoSpread(pose.duoSpread);
        }

        this._scaledRay.subVectors(pose.cameraPos, pose.cameraTarget);
        const baseDist = this._scaledRay.length();
        const scaledDist = Math.min(maxDist, baseDist * candidateScale);
        if (baseDist > 1e-4) {
          this._scaledRay.multiplyScalar(scaledDist / baseDist);
        }
        this.camera.position.copy(pose.cameraTarget).add(this._scaledRay);

        const rollRad = THREE.MathUtils.degToRad(pose.cameraRoll);
        this._rollForward.subVectors(pose.cameraTarget, this.camera.position).normalize();
        if (this._rollForward.lengthSq() > 1e-6) {
          this.camera.up.set(0, 1, 0).applyQuaternion(
            this._rollQuat.setFromAxisAngle(this._rollForward, rollRad)
          );
        }
        if (Math.abs(this.camera.fov - pose.fov) > 0.01) {
          this.camera.fov = pose.fov;
          this.camera.updateProjectionMatrix();
        }
        this.camera.lookAt(pose.cameraTarget);

        const bounds = this.computeScreenNdcBounds();
        const maxExt = Math.max(
          Math.abs(bounds.minX),
          Math.abs(bounds.maxX),
          Math.abs(bounds.minY),
          Math.abs(bounds.maxY)
        );
        if (maxExt > ndcLimit && scaledDist < maxDist - 0.05) {
          const factor = (maxExt / ndcLimit) * 1.015;
          maxNeeded = Math.max(maxNeeded, candidateScale * factor);
        }
      }

      if (maxNeeded <= candidateScale + 1e-4) break;
      candidateScale = maxNeeded;
    }

    this.timelineSafeScale = candidateScale;
  }

  private applyPoseAtTime(t: number, skipCamera: boolean): void {
    const pose = sampleTimeline(this.keyframes, t);

    this.deviceContainer.position.copy(pose.devicePos);
    this.deviceContainer.quaternion.copy(pose.deviceQuat);

    if (this.activeDevice) {
      if (this.activeDevice.kind === 'laptop') {
        this.activeDevice.handle.setLidAngle(pose.lidAngle);
      } else if (this.activeDevice.kind === 'duo') {
        this.activeDevice.handle.setLidAngle(pose.lidAngle);
        this.activeDevice.handle.setDuoSpread(pose.duoSpread);
      }
    }

    if (!skipCamera) {
      if (this.timelineSafeScale > 1.0001) {
        this._scaledRay.subVectors(pose.cameraPos, pose.cameraTarget);
        const rawDist = this._scaledRay.length();
        if (rawDist > 1e-4) {
          const clampedDist = Math.min(this.controls.maxDistance, rawDist * this.timelineSafeScale);
          this._scaledRay.multiplyScalar(clampedDist / rawDist);
          this.camera.position.copy(pose.cameraTarget).add(this._scaledRay);
        } else {
          this.camera.position.copy(pose.cameraPos);
        }
      } else {
        this.camera.position.copy(pose.cameraPos);
      }

      this.controls.target.copy(pose.cameraTarget);
      const rollRad = THREE.MathUtils.degToRad(pose.cameraRoll);
      this._rollForward.subVectors(pose.cameraTarget, this.camera.position).normalize();
      if (this._rollForward.lengthSq() > 1e-6) {
        this.camera.up.set(0, 1, 0).applyQuaternion(
          this._rollQuat.setFromAxisAngle(this._rollForward, rollRad)
        );
      }

      if (Math.abs(this.camera.fov - pose.fov) > 0.01) {
        this.camera.fov = pose.fov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(pose.cameraTarget);
    }
  }

  resize(width: number, height: number): void {
    const w = Math.max(2, Math.floor(width));
    const h = Math.max(2, Math.floor(height));
    if (this.isOfflineMode) return;
    this.savedWidth = w;
    this.savedHeight = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.recomputeTimelineSafeScale();
    this.applyPoseAtTime(this.normalizedTime, this.manualCameraOverride);
  }

  private startLoop(): void {
    const tick = (nowMs: number) => {
      if (this.isDisposed) return;
      this.rafId = window.requestAnimationFrame(tick);

      if (this.isOfflineMode) return;

      if (this.lastFpsSampleMs > 0) {
        const frameDelta = nowMs - this.lastFpsSampleMs;
        if (frameDelta > 0 && frameDelta < 250) {
          this.frameTimesMs.push(frameDelta);
          if (this.frameTimesMs.length > 120) {
            this.frameTimesMs.shift();
          }
        }
      }
      this.lastFpsSampleMs = nowMs;

      const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
      this.lastFrameMs = nowMs;

      if (this.isMotionRecording) {
        this.controls.update();
        const elapsedSec = Math.max(0, (nowMs - this.motionRecordStartMs) / 1000);
        const progress = Math.min(1, elapsedSec / this.durationSec);
        this.normalizedTime = progress;
        this.notifyTimeListeners(progress);

        if (nowMs - this.motionRecordLastSampleMs >= 95 || progress >= 1) {
          this.motionRecordLastSampleMs = nowMs;
          this.motionRecordSamples.push({
            time: progress,
            ...this.captureCameraState(),
          });
        }
        if (progress >= 1) {
          this.stopMotionRecording(true);
        }
      } else if (this.isPlaying && this.keyframes.length > 0) {
        let next = this.normalizedTime + dt / this.durationSec;
        let ended = false;
        if (next >= 1) {
          if (this.loop) {
            next = next % 1;
          } else {
            next = 1;
            this.isPlaying = false;
            ended = true;
          }
        }
        this.normalizedTime = next;
        this.applyPoseAtTime(this.normalizedTime, this.manualCameraOverride);
        this.notifyTimeListeners(this.normalizedTime);
        if (ended) {
          this.callbacks.onTimeUpdate(this.normalizedTime);
        }
      } else if (this.manualCameraOverride) {
        this.controls.update();
      }

      this.primarySlot.updateVideoFrame();
      this.secondarySlot.updateVideoFrame();
      this.updateScreenBleed(false);

      this.renderer.render(this.scene, this.camera);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  beginOfflineCapture(
    width: number,
    height: number,
    transparent: boolean,
    supersample = true
  ): void {
    this.isOfflineMode = true;
    this.savedWasPlaying = this.isPlaying;
    this.savedManualOverride = this.manualCameraOverride;
    this.savedPixelRatio = this.renderer.getPixelRatio();
    this.savedWidth = this.canvas.width;
    this.savedHeight = this.canvas.height;

    this.isPlaying = false;
    this.isMotionRecording = false;
    this.manualCameraOverride = false;
    this.clearPendingCameraCommit();
    this.controls.enabled = false;
    this.primarySlot.setVideoPlaying(false);
    this.secondarySlot.setVideoPlaying(false);

    let renderW = width;
    let renderH = height;
    if (supersample && this.aaMode === 'ultra') {
      const scale = width <= 960 ? 2 : width <= 1920 ? 1.5 : 1;
      const maxDim = 2880;
      const clampedScale = Math.min(scale, maxDim / Math.max(width, height));
      if (clampedScale > 1.05) {
        renderW = Math.round((width * clampedScale) / 2) * 2;
        renderH = Math.round((height * clampedScale) / 2) * 2;
      }
    }

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(renderW, renderH, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.recomputeTimelineSafeScale();

    if (transparent) {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
    } else {
      this.scene.background = this.backgroundTexture;
      this.renderer.setClearColor(0x0b0c10, 1);
    }
  }

  async renderAtNormalizedTime(normalizedTime: number): Promise<void> {
    const t = THREE.MathUtils.clamp(normalizedTime, 0, 1);
    const sec = t * this.durationSec;

    this.applyPoseAtTime(t, false);
    this.sampleScreens.update(sec, true);
    await this.primarySlot.seekVideoTo(sec);
    await this.secondarySlot.seekVideoTo(sec);
    this.updateScreenBleed(true);

    this.renderer.render(this.scene, this.camera);
  }

  endOfflineCapture(): void {
    this.controls.enabled = true;
    this.manualCameraOverride = this.savedManualOverride;
    this.isPlaying = this.savedWasPlaying;

    this.renderer.setPixelRatio(this.savedPixelRatio);
    const cssW = this.canvas.clientWidth || this.savedWidth;
    const cssH = this.canvas.clientHeight || this.savedHeight;
    this.renderer.setSize(cssW, cssH, false);
    this.camera.aspect = cssW / cssH;
    this.camera.updateProjectionMatrix();

    this.setBackground(this.savedBackgroundId);
    this.recomputeTimelineSafeScale();
    this.applyPoseAtTime(this.normalizedTime, this.manualCameraOverride);

    this.isOfflineMode = false;
    this.lastFrameMs = performance.now();
    if (this.isPlaying) {
      this.primarySlot.setVideoPlaying(true);
      this.secondarySlot.setVideoPlaying(true);
    }
    this.renderer.render(this.scene, this.camera);
  }

  getDurationSec(): number {
    return this.durationSec;
  }

  getMemoryInfo(): { geometries: number; textures: number } {
    return {
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
    };
  }

  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.clearPendingCameraCommit();
    window.cancelAnimationFrame(this.rafId);

    this.controls.dispose();
    disposeObject3D(this.deviceContainer);
    disposeObject3D(this.scene);

    this.sampleScreens.dispose();
    this.primarySlot.dispose();
    this.secondarySlot.dispose();
    disposeTexture(this.backgroundTexture);
    disposeTexture(this.backdropTextTexture);
    this.envRenderTarget.dispose();

    disposeMaterial(this.contactShadowMesh.material as THREE.Material);
    disposeMaterial(this.shadowCatcherMesh.material as THREE.Material);
    disposeMaterial(this.backdropTextMesh.material as THREE.Material);

    this.renderer.dispose();
    if (window.__mockstageDebug) {
      delete window.__mockstageDebug;
    }
  }
}
