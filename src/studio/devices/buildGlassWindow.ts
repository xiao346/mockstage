import * as THREE from 'three';
import { DeviceFinish } from '../schema';
import {
  createBeadBlastedMaps,
  createExtrudedRoundedBox,
  createFinishMaterials,
  createRoundedScreenGeometry,
  createScreenMaterial,
} from './geometryHelpers';

export interface GlassWindowHandle {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenMaterial: THREE.MeshBasicMaterial;
  setTrafficLights: (visible: boolean) => void;
  setScreenBrightness: (brightness: number) => void;
}

export function buildGlassWindow(
  finish: DeviceFinish,
  initialTexture?: THREE.Texture | null
): GlassWindowHandle {
  const group = new THREE.Group();
  group.name = 'GlassWindowDevice';

  const maps = createBeadBlastedMaps();
  const mats = createFinishMaterials(finish, maps, { brushed: false });
  const screenMaterial = createScreenMaterial(initialTexture);

  const winW = 3.44;
  const winH = 2.26;

  // Rear frosted glass spatial halo plate
  const backGlassGeo = createExtrudedRoundedBox(
    winW + 0.18,
    winH + 0.18,
    0.042,
    0.16,
    0.012,
    0.012,
    5,
    28
  );
  const frostedMat = new THREE.MeshPhysicalMaterial({
    color: finish === 'white' || finish === 'silver' ? 0xdbe3f4 : 0x8ea6cf,
    transparent: true,
    opacity: 0.24,
    roughness: 0.2,
    metalness: 0.04,
    transmission: 0.45,
    thickness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
  });
  const backGlass = new THREE.Mesh(backGlassGeo, frostedMat);
  backGlass.position.set(0, 0, -0.095);
  backGlass.castShadow = true;
  group.add(backGlass);

  // Main anodized/glass slab
  const frameGeo = createExtrudedRoundedBox(winW, winH, 0.055, 0.12, 0.012, 0.012, 5, 28);
  const frameMesh = new THREE.Mesh(frameGeo, mats.bodyMat);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  group.add(frameMesh);

  // Chrome titlebar strip
  const titlebarH = 0.135;
  const barGeo = createRoundedScreenGeometry(winW - 0.06, titlebarH, 0.075, 16);
  const barMat = new THREE.MeshStandardMaterial({
    color: finish === 'white' || finish === 'silver' ? 0xe7e9ef : 0x161922,
    roughness: 0.32,
    metalness: 0.16,
    envMapIntensity: 0.9,
  });
  const barMesh = new THREE.Mesh(barGeo, barMat);
  barMesh.position.set(0, winH / 2 - titlebarH / 2 - 0.03, 0.0285);
  group.add(barMesh);

  // macOS-style traffic light dots
  const dotGeo = new THREE.CircleGeometry(0.024, 18);
  const dotSpecs: [number, number][] = [
    [-winW / 2 + 0.13, 0xff5f57],
    [-winW / 2 + 0.21, 0xfebc2e],
    [-winW / 2 + 0.29, 0x28c840],
  ];
  const trafficGroup = new THREE.Group();
  for (const [dx, col] of dotSpecs) {
    const dotMat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.set(dx, winH / 2 - titlebarH / 2 - 0.03, 0.031);
    trafficGroup.add(dot);
  }
  group.add(trafficGroup);

  // Active display canvas
  const screenW = winW - 0.08;
  const screenH = winH - 0.2;
  const screenGeo = createRoundedScreenGeometry(screenW, screenH, 0.07, 24);
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.set(0, -0.06, 0.029);
  group.add(screenMesh);

  // Front glass reflection sheen
  const coverMesh = new THREE.Mesh(screenGeo.clone(), mats.coverGlassMat);
  coverMesh.position.set(0, -0.06, 0.031);
  group.add(coverMesh);

  const setTrafficLights = (visible: boolean) => {
    trafficGroup.visible = visible;
    barMesh.visible = visible;
    screenMesh.position.y = visible ? -0.06 : 0;
    screenMesh.scale.y = visible ? 1 : 1.06;
    coverMesh.position.y = screenMesh.position.y;
    coverMesh.scale.y = screenMesh.scale.y;
  };

  const setScreenBrightness = (brightness: number) => {
    const b = THREE.MathUtils.clamp(brightness, 0.35, 1.5);
    screenMaterial.color.setRGB(b, b, b);
  };

  return {
    group,
    screenMesh,
    screenMaterial,
    setTrafficLights,
    setScreenBrightness,
  };
}
