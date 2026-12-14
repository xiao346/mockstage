import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildDuo, DuoHandle } from '../studio/devices/buildDuo';
import { buildLaptop, LaptopHandle } from '../studio/devices/buildLaptop';
import { buildPhone, PhoneHandle } from '../studio/devices/buildPhone';
import { disposeMaterial, disposeObject3D, disposeTexture } from '../studio/dispose';
import { DeviceFinish } from '../studio/schema';
import { SampleScreenController } from '../studio/textures/sampleScreens';

export type ShowcaseDevice = 'laptop' | 'phone' | 'duo';

interface LandingShowcaseCanvasProps {
  device: ShowcaseDevice;
  finish: DeviceFinish;
  paused: boolean;
  ariaLabel: string;
}

type ShowcaseHandle =
  | { kind: 'laptop'; handle: LaptopHandle }
  | { kind: 'phone'; handle: PhoneHandle }
  | { kind: 'duo'; handle: DuoHandle };

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 16, 256, 256, 250);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
    grad.addColorStop(0.38, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.72, 'rgba(0, 0, 0, 0.1)');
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
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
    grad.addColorStop(0, coreHex);
    grad.addColorStop(0.55, coreHex);
    grad.addColorStop(1, edgeHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function bakeShowcaseEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0e15);

  const addPanel = (
    w: number,
    h: number,
    coreHex: string,
    edgeHex: string,
    intensity: number,
    pos: [number, number, number]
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
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };

  addPanel(14, 9, '#ffffff', '#101622', 2.8, [0, 8.5, 1.2]);
  addPanel(4.5, 11, '#fff6eb', '#161412', 3.1, [8.5, 3.2, 6.2]);
  addPanel(3.5, 11, '#b6d4ff', '#0b1322', 2.7, [-8.5, 3.5, -5.0]);
  addPanel(14, 14, '#323c52', '#0a0c10', 1.0, [0, -7.2, 0]);

  const target = pmrem.fromScene(envScene, 0.035);
  disposeObject3D(envScene);
  pmrem.dispose();
  return target;
}

const CAMERA_FRAMING: Record<
  ShowcaseDevice,
  { pos: [number, number, number]; target: [number, number, number]; floorY: number; ampX: number }
> = {
  laptop: { pos: [-0.35, 0.56, 5.45], target: [0, -0.14, -0.1], floorY: -1.04, ampX: 0.92 },
  phone: { pos: [-0.25, 0.25, 4.75], target: [0, -0.05, 0], floorY: -1.52, ampX: 0.72 },
  duo: { pos: [-0.2, 0.56, 6.4], target: [0, -0.14, -0.08], floorY: -1.3, ampX: 0.96 },
};

export function LandingShowcaseCanvas({
  device,
  finish,
  paused,
  ariaLabel,
}: LandingShowcaseCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const deviceRef = useRef<ShowcaseDevice>(device);
  deviceRef.current = device;

  const sceneRefs = useRef<{
    deviceContainer: THREE.Group;
    sampleScreens: SampleScreenController;
    active: ShowcaseHandle | null;
    contactShadow: THREE.Mesh;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    manualActive: boolean;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const envTarget = bakeShowcaseEnvironment(renderer);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.15;

    const camera = new THREE.PerspectiveCamera(29.5, 16 / 9, 0.1, 60);
    const controls = new OrbitControls(camera, canvas);
    controls.enableZoom = false; // Allow native vertical page scrolling smoothly
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = Math.PI * 0.26;
    controls.maxPolarAngle = Math.PI * 0.62;

    scene.add(new THREE.HemisphereLight(0xeef3ff, 0x161a24, 0.72));
    const keyLight = new THREE.DirectionalLight(0xfffcf5, 2.35);
    keyLight.position.set(5.2, 5.8, 4.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7cb8ff, 1.55);
    rimLight.position.set(-4.5, 2.6, -4.8);
    scene.add(rimLight);

    const contactTex = createContactShadowTexture();
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    const contactGeo = new THREE.PlaneGeometry(7.2, 5.2);
    contactGeo.rotateX(-Math.PI / 2);
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.position.y = -1.04;
    scene.add(contactShadow);

    const deviceContainer = new THREE.Group();
    scene.add(deviceContainer);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const sampleScreens = new SampleScreenController(maxAniso);

    const state = {
      deviceContainer,
      sampleScreens,
      active: null as ShowcaseHandle | null,
      contactShadow,
      camera,
      controls,
      manualActive: false,
    };
    sceneRefs.current = state;

    controls.addEventListener('start', () => {
      state.manualActive = true;
    });

    const resizeToContainer = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(150, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resizeToContainer();
    const ro = new ResizeObserver(resizeToContainer);
    ro.observe(container);

    let rafId = 0;
    let lastMs = performance.now();
    let sweepPhase = 0.25;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.08, Math.max(0, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      if (!pausedRef.current && !state.manualActive) {
        sweepPhase += dt * 0.55;
        const spec = CAMERA_FRAMING[deviceRef.current];
        const baseZ = spec.pos[2];
        const baseY = spec.pos[1];
        const aspectBoost = camera.aspect < 1.68 ? 1.72 / Math.max(0.75, camera.aspect) : 1.0;
        const x = Math.sin(sweepPhase) * spec.ampX;
        const y = baseY + Math.cos(sweepPhase * 0.7) * 0.08;
        const z = baseZ * aspectBoost - Math.cos(sweepPhase * 2) * 0.14;
        camera.position.set(x, y, z);
        controls.target.set(...spec.target);
        camera.lookAt(...spec.target);
      } else {
        controls.update();
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      const skip = new Set<THREE.Texture>([
        sampleScreens.desktopTexture,
        sampleScreens.mobileTexture,
        envTarget.texture,
        contactTex,
      ]);
      disposeObject3D(deviceContainer, skip);
      disposeObject3D(scene, skip);
      sampleScreens.dispose();
      envTarget.dispose();
      disposeTexture(contactTex);
      disposeMaterial(contactMat);
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Swap 3D device / finish cleanly with zero memory leaks
  useEffect(() => {
    const state = sceneRefs.current;
    if (!state) return;

    const skip = new Set<THREE.Texture>([
      state.sampleScreens.desktopTexture,
      state.sampleScreens.mobileTexture,
    ]);
    disposeObject3D(state.deviceContainer, skip);
    state.active = null;
    state.manualActive = false;

    if (device === 'laptop') {
      const handle = buildLaptop(finish, state.sampleScreens.desktopTexture);
      handle.setLidAngle(108);
      handle.setScreenBleed(new THREE.Color(0x5294ff), 1.05);
      state.active = { kind: 'laptop', handle };
      state.deviceContainer.add(handle.group);
    } else if (device === 'phone') {
      const handle = buildPhone(finish, state.sampleScreens.mobileTexture);
      state.active = { kind: 'phone', handle };
      state.deviceContainer.add(handle.group);
    } else {
      const handle = buildDuo(
        finish,
        state.sampleScreens.desktopTexture,
        state.sampleScreens.mobileTexture
      );
      handle.setLidAngle(108);
      handle.setDuoSpread(0.76);
      handle.setScreenBleed(new THREE.Color(0x5294ff), 1.05);
      state.active = { kind: 'duo', handle };
      state.deviceContainer.add(handle.group);
    }

    const spec = CAMERA_FRAMING[device];
    const aspectBoost = state.camera.aspect < 1.68 ? 1.72 / Math.max(0.75, state.camera.aspect) : 1.0;
    state.contactShadow.position.y = spec.floorY;
    state.camera.position.set(spec.pos[0], spec.pos[1], spec.pos[2] * aspectBoost);
    state.controls.target.set(...spec.target);
    state.camera.lookAt(...spec.target);
    state.controls.update();
  }, [device, finish]);

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
      />
    </div>
  );
}
