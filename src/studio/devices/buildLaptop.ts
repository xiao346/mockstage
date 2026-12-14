import * as THREE from 'three';
import { DeviceFinish } from '../schema';
import {
  createBeadBlastedMaps,
  createExtrudedRoundedBox,
  createFinishMaterials,
  createIridescentLensMaterial,
  createRoundedScreenGeometry,
  createScreenMaterial,
} from './geometryHelpers';

export interface LaptopHandle {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenMaterial: THREE.MeshBasicMaterial;
  setLidAngle: (deg: number) => void;
  setScreenBrightness: (brightness: number) => void;
  setScreenBleed: (color: THREE.Color, screenBrightness: number) => void;
}

interface KeycapPlacement {
  x: number;
  z: number;
  w: number;
  h: number;
}

const KEY_ROWS: { units: number[]; labels: string[] }[] = [
  {
    units: [1.15, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.35],
    labels: ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', ''],
  },
  {
    units: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.55],
    labels: ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'delete'],
  },
  {
    units: [1.45, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
    labels: ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  },
  {
    units: [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8],
    labels: ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'return'],
  },
  {
    units: [2.2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.35],
    labels: ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift'],
  },
  {
    units: [1, 1, 1, 1.25, 5.1, 1.25, 1, 1, 1, 1],
    labels: ['fn', 'ctrl', 'opt', 'cmd', '', 'cmd', 'opt', '<', '^v', '>'],
  },
];

function computeKeycapLayout(wellW: number, wellD: number): KeycapPlacement[] {
  const padX = 0.04;
  const padZ = 0.036;
  const innerW = wellW - padX * 2;
  const innerD = wellD - padZ * 2;
  const gap = 0.022;
  const rowD = (innerD - gap * (KEY_ROWS.length - 1)) / KEY_ROWS.length;

  const caps: KeycapPlacement[] = [];
  KEY_ROWS.forEach((row, rIdx) => {
    const unitsTotal = row.units.reduce((a, b) => a + b, 0);
    const totalGaps = gap * (row.units.length - 1);
    const unitW = (innerW - totalGaps) / unitsTotal;
    const h = rIdx === 0 ? rowD * 0.78 : rowD;
    const zCenter = -wellD / 2 + padZ + rIdx * (rowD + gap) + rowD / 2 + (rIdx === 0 ? rowD * 0.1 : 0);

    let cx = -wellW / 2 + padX;
    for (const u of row.units) {
      const w = u * unitW;
      caps.push({
        x: cx + w / 2,
        z: zCenter,
        w,
        h,
      });
      cx += w + gap;
    }
  });

  return caps;
}

function createKeycapLegendTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const padX = 20;
    const padY = 18;
    const innerW = canvas.width - padX * 2;
    const innerH = canvas.height - padY * 2;
    const gap = 10;
    const rowH = (innerH - gap * (KEY_ROWS.length - 1)) / KEY_ROWS.length;

    KEY_ROWS.forEach((row, rIdx) => {
      const unitsTotal = row.units.reduce((a, b) => a + b, 0);
      const totalGaps = gap * (row.units.length - 1);
      const unitW = (innerW - totalGaps) / unitsTotal;
      const h = rIdx === 0 ? rowH * 0.78 : rowH;
      const yTop = padY + rIdx * (rowH + gap) + (rIdx === 0 ? rowH * 0.2 : 0);

      let cx = padX;
      row.units.forEach((u, cIdx) => {
        const kw = u * unitW;
        const label = row.labels[cIdx];
        if (label) {
          ctx.fillStyle = 'rgba(235, 240, 250, 0.72)';
          ctx.font = label.length > 1
            ? '500 13px "Plus Jakarta Sans", sans-serif'
            : '600 17px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, cx + kw / 2, yTop + h / 2);
        }
        cx += kw + gap;
      });
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createSpeakerGrilleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cols = 10;
    const rows = 48;
    const dx = canvas.width / (cols + 1);
    const dy = canvas.height / (rows + 1);
    ctx.fillStyle = 'rgba(10, 11, 15, 0.85)';
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        ctx.beginPath();
        ctx.arc(c * dx, r * dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function buildLaptop(
  finish: DeviceFinish,
  initialTexture?: THREE.Texture | null
): LaptopHandle {
  const group = new THREE.Group();
  group.name = 'LaptopDevice';

  const maps = createBeadBlastedMaps();
  const mats = createFinishMaterials(finish, maps, { brushed: false });
  const screenMaterial = createScreenMaterial(initialTexture);

  const baseW = 3.42;
  const baseD = 2.34;
  const baseH = 0.108;

  // High-smoothness CNC unibody base chassis
  const baseGeo = createExtrudedRoundedBox(baseW, baseD, baseH, 0.15, 0.024, 0.024, 8, 32);
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, mats.bodyMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Subtle rubber feet
  const footGeo = new THREE.CylinderGeometry(0.082, 0.092, 0.016, 24);
  const footPositions: [number, number][] = [
    [-1.38, -0.88],
    [1.38, -0.88],
    [-1.38, 0.88],
    [1.38, 0.88],
  ];
  for (const [fx, fz] of footPositions) {
    const foot = new THREE.Mesh(footGeo, mats.darkMat);
    foot.position.set(fx, -baseH / 2 - 0.003, fz);
    foot.castShadow = true;
    group.add(foot);
  }

  // Side CNC I/O ports (Thunderbolt USB-C + MagSafe + Audio)
  const portWellMat = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    roughness: 0.72,
    metalness: 0.3,
  });
  const usbcGeo = createExtrudedRoundedBox(0.016, 0.026, 0.088, 0.011, 0.002, 0.002, 2, 8);
  for (const pz of [-0.62, -0.44]) {
    const portL = new THREE.Mesh(usbcGeo, portWellMat);
    portL.position.set(-baseW / 2 + 0.004, 0, pz);
    group.add(portL);
  }
  const magsafeGeo = createExtrudedRoundedBox(0.016, 0.028, 0.135, 0.01, 0.002, 0.002, 2, 8);
  const magsafe = new THREE.Mesh(magsafeGeo, portWellMat);
  magsafe.position.set(-baseW / 2 + 0.004, 0, -0.82);
  group.add(magsafe);

  const hdmiGeo = createExtrudedRoundedBox(0.016, 0.028, 0.145, 0.006, 0.002, 0.002, 2, 8);
  const hdmi = new THREE.Mesh(hdmiGeo, portWellMat);
  hdmi.position.set(baseW / 2 - 0.004, 0, -0.74);
  group.add(hdmi);
  const usbcR = new THREE.Mesh(usbcGeo, portWellMat);
  usbcR.position.set(baseW / 2 - 0.004, 0, -0.5);
  group.add(usbcR);

  // Keyboard well recess
  const kbWellW = 2.74;
  const kbWellD = 1.12;
  const kbWellGeo = createExtrudedRoundedBox(kbWellW, kbWellD, 0.018, 0.052, 0.005, 0.005, 3, 16);
  kbWellGeo.rotateX(Math.PI / 2);
  const kbWellMesh = new THREE.Mesh(kbWellGeo, mats.darkMat);
  kbWellMesh.position.set(0, baseH / 2 - 0.004, -0.25);
  kbWellMesh.receiveShadow = true;
  group.add(kbWellMesh);

  // Subtle under-key backlit diffusion bed
  const kbBacklightGeo = new THREE.PlaneGeometry(kbWellW - 0.08, kbWellD - 0.07);
  kbBacklightGeo.rotateX(-Math.PI / 2);
  const kbBacklightMat = new THREE.MeshBasicMaterial({
    color: 0xdbe6ff,
    transparent: true,
    opacity: 0.14,
  });
  const kbBacklight = new THREE.Mesh(kbBacklightGeo, kbBacklightMat);
  kbBacklight.position.set(0, baseH / 2 + 0.0045, -0.25);
  group.add(kbBacklight);

  // Physical 3D scissor-switch keycaps via 1 single InstancedMesh
  const layout = computeKeycapLayout(kbWellW, kbWellD);
  const unitKeyGeo = createExtrudedRoundedBox(1, 1, 0.012, 0.09, 0.028, 0.003, 3, 8);
  unitKeyGeo.rotateX(Math.PI / 2);
  const keycapMat = new THREE.MeshPhysicalMaterial({
    color: 0x15171d,
    metalness: 0.06,
    roughness: 0.44,
    clearcoat: 0.1,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.9,
  });
  const keycapsInstanced = new THREE.InstancedMesh(unitKeyGeo, keycapMat, layout.length);
  keycapsInstanced.receiveShadow = true;
  const dummy = new THREE.Object3D();
  layout.forEach((cap, idx) => {
    dummy.position.set(cap.x, baseH / 2 + 0.009, -0.25 + cap.z);
    dummy.scale.set(cap.w, 1, cap.h);
    dummy.updateMatrix();
    keycapsInstanced.setMatrixAt(idx, dummy.matrix);
  });
  keycapsInstanced.instanceMatrix.needsUpdate = true;
  group.add(keycapsInstanced);

  // Laser-etched keycap legends overlay
  const legendTex = createKeycapLegendTexture();
  const legendPlaneGeo = new THREE.PlaneGeometry(kbWellW, kbWellD);
  legendPlaneGeo.rotateX(-Math.PI / 2);
  const legendMat = new THREE.MeshBasicMaterial({
    map: legendTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const legendMesh = new THREE.Mesh(legendPlaneGeo, legendMat);
  legendMesh.position.set(0, baseH / 2 + 0.0155, -0.25);
  group.add(legendMesh);

  // CNC micro-perforated speaker grilles flanking the keyboard
  const speakerTex = createSpeakerGrilleTexture();
  const speakerGeo = new THREE.PlaneGeometry(0.18, 1.06);
  speakerGeo.rotateX(-Math.PI / 2);
  const speakerMat = new THREE.MeshBasicMaterial({
    map: speakerTex,
    transparent: true,
    depthWrite: false,
  });
  for (const sx of [-1.52, 1.52]) {
    const sp = new THREE.Mesh(speakerGeo, speakerMat);
    sp.position.set(sx, baseH / 2 + 0.001, -0.25);
    group.add(sp);
  }

  // Etched glass Force Touch trackpad with diamond-cut chamfer border
  const trackpadChamferGeo = createExtrudedRoundedBox(1.24, 0.78, 0.006, 0.06, 0.002, 0.002, 2, 16);
  trackpadChamferGeo.rotateX(Math.PI / 2);
  const trackpadChamfer = new THREE.Mesh(trackpadChamferGeo, mats.chamferMat);
  trackpadChamfer.position.set(0, baseH / 2 - 0.001, 0.68);
  group.add(trackpadChamfer);

  const trackpadGeo = createExtrudedRoundedBox(1.22, 0.76, 0.007, 0.055, 0.002, 0.002, 2, 16);
  trackpadGeo.rotateX(Math.PI / 2);
  const trackpadMesh = new THREE.Mesh(trackpadGeo, mats.accentMat);
  trackpadMesh.position.set(0, baseH / 2 + 0.0008, 0.68);
  trackpadMesh.receiveShadow = true;
  group.add(trackpadMesh);

  // Front thumb-opening scoop recess
  const notchGeo = createExtrudedRoundedBox(0.56, 0.08, 0.018, 0.03, 0.004, 0.004, 2, 10);
  notchGeo.rotateX(Math.PI / 2);
  const notchMesh = new THREE.Mesh(notchGeo, mats.darkMat);
  notchMesh.position.set(0, baseH / 2 - 0.004, baseD / 2 - 0.032);
  group.add(notchMesh);

  // Rear clutch hinge barrel
  const hingeGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.54, 24);
  hingeGeo.rotateZ(Math.PI / 2);
  const hingeMesh = new THREE.Mesh(hingeGeo, mats.darkMat);
  hingeMesh.position.set(0, baseH / 2 + 0.002, -baseD / 2 + 0.055);
  hingeMesh.castShadow = true;
  group.add(hingeMesh);

  // Dynamic screen bleed light casting colored display glow onto keyboard & palm rest
  const bleedLight = new THREE.PointLight(0x6da4ff, 0.85, 4.0, 1.8);
  bleedLight.position.set(0, baseH / 2 + 0.72, -0.35);
  group.add(bleedLight);

  // Articulated lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.name = 'LaptopLidPivot';
  lidPivot.position.set(0, baseH / 2 + 0.009, -baseD / 2 + 0.045);
  group.add(lidPivot);

  const lidW = 3.4;
  const lidH = 2.25;
  const lidT = 0.06;
  const lidCenterY = lidH / 2;

  // Lid aluminum unibody shell
  const lidGeo = createExtrudedRoundedBox(lidW, lidH, lidT, 0.145, 0.016, 0.016, 6, 28);
  const lidMesh = new THREE.Mesh(lidGeo, mats.bodyMat);
  lidMesh.position.set(0, lidCenterY, 0);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  // Polished rear lid emblem disc
  const emblemGeo = new THREE.CircleGeometry(0.17, 36);
  emblemGeo.rotateY(Math.PI);
  const emblemMesh = new THREE.Mesh(emblemGeo, mats.chamferMat);
  emblemMesh.position.set(0, lidCenterY + 0.08, -lidT / 2 - 0.0012);
  lidPivot.add(emblemMesh);

  // Subtle perimeter rubber display gasket
  const gasketGeo = createRoundedScreenGeometry(lidW - 0.05, lidH - 0.05, 0.125, 24);
  const gasketMesh = new THREE.Mesh(gasketGeo, mats.darkMat);
  gasketMesh.position.set(0, lidCenterY, lidT / 2 + 0.0022);
  lidPivot.add(gasketMesh);

  // Optical black glass display bezel
  const bezelGeo = createRoundedScreenGeometry(lidW - 0.08, lidH - 0.08, 0.11, 24);
  const bezelMesh = new THREE.Mesh(bezelGeo, mats.bezelMat);
  bezelMesh.position.set(0, lidCenterY, lidT / 2 + 0.0045);
  lidPivot.add(bezelMesh);

  // Active 16:10 display panel
  const screenW = 3.18;
  const screenH = 1.99;
  const screenGeo = createRoundedScreenGeometry(screenW, screenH, 0.048, 24);
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.set(0, lidCenterY - 0.014, lidT / 2 + 0.0075);
  lidPivot.add(screenMesh);

  // Front anti-reflective cover glass sheen
  const coverMesh = new THREE.Mesh(screenGeo.clone(), mats.coverGlassMat);
  coverMesh.position.set(0, lidCenterY - 0.014, lidT / 2 + 0.011);
  lidPivot.add(coverMesh);

  // Camera housing notch + optical lens element + emerald dot
  const camNotchGeo = createRoundedScreenGeometry(0.24, 0.068, 0.022, 12);
  const camNotchMesh = new THREE.Mesh(camNotchGeo, mats.bezelMat);
  camNotchMesh.position.set(0, lidCenterY + screenH / 2 - 0.044, lidT / 2 + 0.0118);
  lidPivot.add(camNotchMesh);

  const camLensGeo = new THREE.CircleGeometry(0.018, 20);
  const camLensMesh = new THREE.Mesh(camLensGeo, createIridescentLensMaterial());
  camLensMesh.position.set(0, lidCenterY + screenH / 2 - 0.044, lidT / 2 + 0.0128);
  lidPivot.add(camLensMesh);

  const ledGeo = new THREE.CircleGeometry(0.006, 12);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x32d769, toneMapped: false });
  const ledMesh = new THREE.Mesh(ledGeo, ledMat);
  ledMesh.position.set(0.045, lidCenterY + screenH / 2 - 0.044, lidT / 2 + 0.0128);
  lidPivot.add(ledMesh);

  let currentLidDeg = 108;
  let currentBrightness = 1.0;

  const updateBleedIntensity = (color?: THREE.Color) => {
    if (color) {
      bleedLight.color.copy(color);
    }
    const openFactor = THREE.MathUtils.smoothstep(currentLidDeg, 8, 95);
    bleedLight.intensity = 1.05 * openFactor * currentBrightness;
    kbBacklightMat.opacity = 0.14 * openFactor;
    ledMesh.visible = currentLidDeg > 14;
  };

  const setLidAngle = (deg: number) => {
    currentLidDeg = THREE.MathUtils.clamp(deg, 0, 135);
    lidPivot.rotation.x = THREE.MathUtils.degToRad(90 - currentLidDeg);
    updateBleedIntensity();
  };

  const setScreenBrightness = (brightness: number) => {
    currentBrightness = THREE.MathUtils.clamp(brightness, 0.35, 1.5);
    screenMaterial.color.setRGB(currentBrightness, currentBrightness, currentBrightness);
    updateBleedIntensity();
  };

  const setScreenBleed = (color: THREE.Color, screenBrightness: number) => {
    currentBrightness = THREE.MathUtils.clamp(screenBrightness, 0.35, 1.5);
    updateBleedIntensity(color);
  };

  setLidAngle(108);

  const root = new THREE.Group();
  root.name = 'LaptopDevice';
  group.position.y = -0.92;
  root.add(group);

  return {
    group: root,
    screenMesh,
    screenMaterial,
    setLidAngle,
    setScreenBrightness,
    setScreenBleed,
  };
}
