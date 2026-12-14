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

export interface TabletHandle {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenMaterial: THREE.MeshBasicMaterial;
  setScreenBrightness: (brightness: number) => void;
}

export function buildTablet(
  finish: DeviceFinish,
  initialTexture?: THREE.Texture | null
): TabletHandle {
  const group = new THREE.Group();
  group.name = 'TabletDevice';

  const maps = createBeadBlastedMaps();
  const mats = createFinishMaterials(finish, maps, { brushed: false });
  const screenMaterial = createScreenMaterial(initialTexture);

  const tabW = 3.22;
  const tabH = 2.26;
  const tabD = 0.078;

  // Ultra-thin CNC aluminum tablet unibody (10 bevel segments for smooth AA edges)
  const bodyGeo = createExtrudedRoundedBox(tabW, tabH, tabD, 0.14, 0.016, 0.016, 10, 28);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Side volume & top power buttons
  const btnGeo = createExtrudedRoundedBox(0.18, 0.016, 0.028, 0.006, 0.002, 0.002, 2, 8);
  for (const bx of [0.96, 1.18]) {
    const vol = new THREE.Mesh(btnGeo, mats.accentMat);
    vol.position.set(bx, tabH / 2 + 0.005, 0);
    group.add(vol);
  }
  const pwrGeo = createExtrudedRoundedBox(0.016, 0.2, 0.028, 0.006, 0.002, 0.002, 2, 8);
  const pwr = new THREE.Mesh(pwrGeo, mats.accentMat);
  pwr.position.set(tabW / 2 + 0.005, 0.72, 0);
  group.add(pwr);

  // Symmetrical glossy front bezel
  const bezelGeo = createRoundedScreenGeometry(tabW - 0.044, tabH - 0.044, 0.122, 28);
  const bezelMesh = new THREE.Mesh(bezelGeo, mats.bezelMat);
  bezelMesh.position.set(0, 0, tabD / 2 + 0.0025);
  group.add(bezelMesh);

  // Active OLED Tandem screen
  const screenW = tabW - 0.17;
  const screenH = tabH - 0.17;
  const screenGeo = createRoundedScreenGeometry(screenW, screenH, 0.082, 24);
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.set(0, 0, tabD / 2 + 0.0055);
  group.add(screenMesh);

  // Cover glass reflection sheen
  const coverMesh = new THREE.Mesh(screenGeo.clone(), mats.coverGlassMat);
  coverMesh.position.set(0, 0, tabD / 2 + 0.009);
  group.add(coverMesh);

  // Landscape front camera dot
  const fCamGeo = new THREE.CircleGeometry(0.016, 18);
  const fCam = new THREE.Mesh(fCamGeo, createIridescentLensMaterial());
  fCam.position.set(0, tabH / 2 - 0.052, tabD / 2 + 0.0095);
  group.add(fCam);

  // Rear Pro camera module
  const camIslandGeo = createExtrudedRoundedBox(0.38, 0.38, 0.028, 0.09, 0.008, 0.008, 4, 16);
  const camIsland = new THREE.Mesh(camIslandGeo, mats.accentMat);
  camIsland.position.set(tabW / 2 - 0.32, tabH / 2 - 0.32, -tabD / 2 - 0.012);
  group.add(camIsland);

  const rearLensGeo = new THREE.CircleGeometry(0.075, 24);
  rearLensGeo.rotateY(Math.PI);
  const rearLens = new THREE.Mesh(rearLensGeo, createIridescentLensMaterial());
  rearLens.position.set(tabW / 2 - 0.32, tabH / 2 - 0.25, -tabD / 2 - 0.028);
  group.add(rearLens);

  // Docked Magnetic Stylus along top rail
  const stylusGroup = new THREE.Group();
  stylusGroup.position.set(-0.22, tabH / 2 + 0.058, 0.01);

  const penBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f5f8,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.0,
  });

  const shaftGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.85, 24);
  shaftGeo.rotateZ(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, penBodyMat);
  shaft.castShadow = true;
  stylusGroup.add(shaft);

  const tipGeo = new THREE.ConeGeometry(0.036, 0.16, 24);
  tipGeo.rotateZ(-Math.PI / 2);
  const tip = new THREE.Mesh(tipGeo, penBodyMat);
  tip.position.set(1.85 / 2 + 0.08, 0, 0);
  stylusGroup.add(tip);

  const nibGeo = new THREE.SphereGeometry(0.008, 12, 12);
  const nib = new THREE.Mesh(nibGeo, mats.darkMat);
  nib.position.set(1.85 / 2 + 0.16, 0, 0);
  stylusGroup.add(nib);

  const capGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.12, 24);
  capGeo.rotateZ(Math.PI / 2);
  const cap = new THREE.Mesh(capGeo, mats.chamferMat);
  cap.position.set(-1.85 / 2 - 0.04, 0, 0);
  stylusGroup.add(cap);

  group.add(stylusGroup);

  const setScreenBrightness = (brightness: number) => {
    const b = THREE.MathUtils.clamp(brightness, 0.35, 1.5);
    screenMaterial.color.setRGB(b, b, b);
  };

  return {
    group,
    screenMesh,
    screenMaterial,
    setScreenBrightness,
  };
}
