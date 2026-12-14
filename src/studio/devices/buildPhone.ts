import * as THREE from 'three';
import { DeviceFinish } from '../schema';
import {
  createBrushedTitaniumMaps,
  createExtrudedRoundedBox,
  createFinishMaterials,
  createIridescentLensMaterial,
  createRoundedScreenGeometry,
  createScreenMaterial,
} from './geometryHelpers';

export interface PhoneHandle {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenMaterial: THREE.MeshBasicMaterial;
  setDynamicIsland: (visible: boolean) => void;
  setScreenBrightness: (brightness: number) => void;
}

export function buildPhone(
  finish: DeviceFinish,
  initialTexture?: THREE.Texture | null
): PhoneHandle {
  const group = new THREE.Group();
  group.name = 'PhoneDevice';

  const maps = createBrushedTitaniumMaps();
  const mats = createFinishMaterials(finish, maps, { brushed: true });
  const screenMaterial = createScreenMaterial(initialTexture);

  const phoneW = 1.38;
  const phoneH = 2.86;
  const phoneD = 0.156;
  const cornerR = 0.22;

  // Brushed Grade-5 titanium/aluminum perimeter frame (10 bevel segments for liquid-smooth AA edges)
  const bodyGeo = createExtrudedRoundedBox(
    phoneW,
    phoneH,
    phoneD,
    cornerR,
    0.024,
    0.024,
    10,
    36
  );
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Tactile chamfered hardware side buttons
  const addButton = (x: number, y: number, h: number) => {
    const btnGeo = createExtrudedRoundedBox(0.026, h, 0.048, 0.01, 0.004, 0.004, 3, 10);
    const btn = new THREE.Mesh(btnGeo, mats.accentMat);
    btn.position.set(x, y, 0);
    btn.castShadow = true;
    group.add(btn);
  };
  addButton(phoneW / 2 + 0.006, 0.34, 0.36); // Power
  addButton(-phoneW / 2 - 0.006, 0.72, 0.14); // Action
  addButton(-phoneW / 2 - 0.006, 0.42, 0.24); // Vol+
  addButton(-phoneW / 2 - 0.006, 0.12, 0.24); // Vol-

  // Dielectric antenna bands
  const bandGeo = new THREE.BoxGeometry(0.032, 0.018, phoneD * 0.74);
  for (const [bx, by] of [
    [-phoneW / 2 + 0.004, 1.06],
    [phoneW / 2 - 0.004, 1.06],
    [-phoneW / 2 + 0.004, -1.06],
    [phoneW / 2 - 0.004, -1.06],
  ] as [number, number][]) {
    const band = new THREE.Mesh(bandGeo, mats.darkMat);
    band.position.set(bx, by, 0);
    group.add(band);
  }

  // Bottom USB-C port & speaker perforations
  const usbcGeo = createExtrudedRoundedBox(0.18, 0.014, 0.056, 0.018, 0.003, 0.003, 2, 10);
  const usbcPort = new THREE.Mesh(usbcGeo, mats.darkMat);
  usbcPort.position.set(0, -phoneH / 2 + 0.004, 0);
  group.add(usbcPort);

  const holeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12);
  for (const hx of [-0.36, -0.31, -0.26, -0.21, 0.21, 0.26, 0.31, 0.36]) {
    const hole = new THREE.Mesh(holeGeo, mats.darkMat);
    hole.position.set(hx, -phoneH / 2 + 0.003, 0);
    group.add(hole);
  }

  // Optical glossy Ceramic Shield front bezel
  const bezelGeo = createRoundedScreenGeometry(phoneW - 0.056, phoneH - 0.056, 0.195, 32);
  const bezelMesh = new THREE.Mesh(bezelGeo, mats.bezelMat);
  bezelMesh.position.set(0, 0, phoneD / 2 + 0.0025);
  group.add(bezelMesh);

  // Subtle top earpiece speaker micro-slit
  const earGeo = createRoundedScreenGeometry(0.24, 0.018, 0.009, 10);
  const earMesh = new THREE.Mesh(earGeo, mats.darkMat);
  earMesh.position.set(0, phoneH / 2 - 0.045, phoneD / 2 + 0.0045);
  group.add(earMesh);

  // Active OLED screen surface
  const screenW = 1.24;
  const screenH = 2.71;
  const screenGeo = createRoundedScreenGeometry(screenW, screenH, 0.16, 32);
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.set(0, 0, phoneD / 2 + 0.0055);
  group.add(screenMesh);

  // Front anti-reflective cover glass sheen
  const coverMesh = new THREE.Mesh(screenGeo.clone(), mats.coverGlassMat);
  coverMesh.position.set(0, 0, phoneD / 2 + 0.009);
  group.add(coverMesh);

  // Dynamic Island capsule + iridescent front camera iris + FaceID dot
  const islandGeo = createRoundedScreenGeometry(0.36, 0.105, 0.052, 20);
  const islandMesh = new THREE.Mesh(islandGeo, mats.bezelMat);
  islandMesh.position.set(0, screenH / 2 - 0.115, phoneD / 2 + 0.0105);
  group.add(islandMesh);

  const frontLensGeo = new THREE.CircleGeometry(0.025, 24);
  const frontLensMat = createIridescentLensMaterial();
  const frontCam = new THREE.Mesh(frontLensGeo, frontLensMat);
  frontCam.position.set(0.095, screenH / 2 - 0.115, phoneD / 2 + 0.0115);
  group.add(frontCam);

  const faceIdGeo = new THREE.CircleGeometry(0.014, 16);
  const faceIdDot = new THREE.Mesh(faceIdGeo, mats.darkMat);
  faceIdDot.position.set(-0.085, screenH / 2 - 0.115, phoneD / 2 + 0.0115);
  group.add(faceIdDot);

  // Frosted satin rear glass panel
  const backGeo = createRoundedScreenGeometry(phoneW - 0.072, phoneH - 0.072, 0.188, 32);
  backGeo.rotateY(Math.PI);
  const backMesh = new THREE.Mesh(backGeo, mats.glassBackMat);
  backMesh.position.set(0, 0, -phoneD / 2 - 0.0012);
  group.add(backMesh);

  // Raised translucent glass camera plateau
  const plateauGeo = createExtrudedRoundedBox(0.64, 0.66, 0.052, 0.15, 0.014, 0.014, 5, 20);
  const plateauMesh = new THREE.Mesh(plateauGeo, mats.glassBackMat);
  plateauMesh.position.set(0.3, phoneH / 2 - 0.45, -phoneD / 2 - 0.022);
  plateauMesh.castShadow = true;
  group.add(plateauMesh);

  // Multi-layer Pro triple camera optics
  const outerBarrelGeo = new THREE.CylinderGeometry(0.118, 0.124, 0.034, 36);
  outerBarrelGeo.rotateX(Math.PI / 2);
  const chamferRingGeo = new THREE.TorusGeometry(0.112, 0.01, 14, 36);
  chamferRingGeo.rotateY(Math.PI);
  const baffleWellGeo = new THREE.CircleGeometry(0.1, 32);
  baffleWellGeo.rotateY(Math.PI);
  const sapphireLensGeo = new THREE.CircleGeometry(0.068, 32);
  sapphireLensGeo.rotateY(Math.PI);
  const irisRingGeo = new THREE.TorusGeometry(0.044, 0.005, 10, 28);
  irisRingGeo.rotateY(Math.PI);

  const lensGlassMat = createIridescentLensMaterial();

  const lensCoords: [number, number][] = [
    [0.44, phoneH / 2 - 0.3],
    [0.44, phoneH / 2 - 0.6],
    [0.16, phoneH / 2 - 0.45],
  ];

  for (const [lx, ly] of lensCoords) {
    const barrel = new THREE.Mesh(outerBarrelGeo, mats.accentMat);
    barrel.position.set(lx, ly, -phoneD / 2 - 0.052);
    group.add(barrel);

    const ring = new THREE.Mesh(chamferRingGeo, mats.chamferMat);
    ring.position.set(lx, ly, -phoneD / 2 - 0.069);
    group.add(ring);

    const well = new THREE.Mesh(baffleWellGeo, mats.bezelMat);
    well.position.set(lx, ly, -phoneD / 2 - 0.067);
    group.add(well);

    const sapphire = new THREE.Mesh(sapphireLensGeo, lensGlassMat);
    sapphire.position.set(lx, ly, -phoneD / 2 - 0.07);
    group.add(sapphire);

    const iris = new THREE.Mesh(irisRingGeo, mats.accentMat);
    iris.position.set(lx, ly, -phoneD / 2 - 0.071);
    group.add(iris);
  }

  // True Tone Fresnel Flash + LiDAR scanner
  const flashGeo = new THREE.CircleGeometry(0.044, 24);
  flashGeo.rotateY(Math.PI);
  const flashMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7ebd0,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.9,
  });
  const flashMesh = new THREE.Mesh(flashGeo, flashMat);
  flashMesh.position.set(0.16, phoneH / 2 - 0.27, -phoneD / 2 - 0.05);
  group.add(flashMesh);

  const lidarMesh = new THREE.Mesh(flashGeo, mats.bezelMat);
  lidarMesh.position.set(0.16, phoneH / 2 - 0.63, -phoneD / 2 - 0.05);
  group.add(lidarMesh);

  const setDynamicIsland = (visible: boolean) => {
    islandMesh.visible = visible;
    frontCam.visible = visible;
    faceIdDot.visible = visible;
  };

  const setScreenBrightness = (brightness: number) => {
    const b = THREE.MathUtils.clamp(brightness, 0.35, 1.5);
    screenMaterial.color.setRGB(b, b, b);
  };

  return {
    group,
    screenMesh,
    screenMaterial,
    setDynamicIsland,
    setScreenBrightness,
  };
}
