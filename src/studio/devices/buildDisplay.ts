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

export interface DisplayHandle {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenMaterial: THREE.MeshBasicMaterial;
  setScreenBrightness: (brightness: number) => void;
}

export function buildDisplay(
  finish: DeviceFinish,
  initialTexture?: THREE.Texture | null
): DisplayHandle {
  const group = new THREE.Group();
  group.name = 'StudioDisplayDevice';

  const maps = createBeadBlastedMaps();
  const mats = createFinishMaterials(finish, maps, { brushed: false });
  const screenMaterial = createScreenMaterial(initialTexture);

  const dispW = 3.76;
  const dispH = 2.34;
  const dispD = 0.088;

  // Machined CNC aluminum display enclosure
  const bodyGeo = createExtrudedRoundedBox(dispW, dispH, dispD, 0.06, 0.014, 0.014, 6, 20);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.bodyMat);
  bodyMesh.position.set(0, 0.44, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Rear cooling vent channel & polished rear badge
  const ventGeo = createExtrudedRoundedBox(2.4, 0.04, 0.014, 0.015, 0.002, 0.002, 2, 10);
  const ventMesh = new THREE.Mesh(ventGeo, mats.darkMat);
  ventMesh.position.set(0, 0.44 + dispH / 2 - 0.14, -dispD / 2 - 0.002);
  group.add(ventMesh);

  const emblemGeo = new THREE.CircleGeometry(0.16, 32);
  emblemGeo.rotateY(Math.PI);
  const emblemMesh = new THREE.Mesh(emblemGeo, mats.chamferMat);
  emblemMesh.position.set(0, 0.58, -dispD / 2 - 0.002);
  group.add(emblemMesh);

  // Edge-to-edge optical black front bezel glass
  const bezelGeo = createRoundedScreenGeometry(dispW - 0.036, dispH - 0.036, 0.046, 20);
  const bezelMesh = new THREE.Mesh(bezelGeo, mats.bezelMat);
  bezelMesh.position.set(0, 0.44, dispD / 2 + 0.0015);
  group.add(bezelMesh);

  // Active 16:10 5K display surface
  const screenW = dispW - 0.16;
  const screenH = dispH - 0.16;
  const screenGeo = createRoundedScreenGeometry(screenW, screenH, 0.022, 16);
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.set(0, 0.44, dispD / 2 + 0.003);
  group.add(screenMesh);

  // Anti-reflective front cover glass
  const coverMesh = new THREE.Mesh(screenGeo.clone(), mats.coverGlassMat);
  coverMesh.position.set(0, 0.44, dispD / 2 + 0.0055);
  group.add(coverMesh);

  // Top bezel webcam iris
  const camGeo = new THREE.CircleGeometry(0.018, 20);
  const camMesh = new THREE.Mesh(camGeo, createIridescentLensMaterial());
  camMesh.position.set(0, 0.44 + dispH / 2 - 0.048, dispD / 2 + 0.005);
  group.add(camMesh);

  // Sculpted counterbalanced aluminum stand arm
  const armGeo = createExtrudedRoundedBox(0.54, 1.38, 0.048, 0.04, 0.008, 0.008, 4, 14);
  const armMesh = new THREE.Mesh(armGeo, mats.accentMat);
  armMesh.position.set(0, -0.32, -0.34);
  armMesh.rotation.x = THREE.MathUtils.degToRad(14);
  armMesh.castShadow = true;
  armMesh.receiveShadow = true;
  group.add(armMesh);

  // Rear cylindrical hinge mount
  const mountGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.56, 24);
  mountGeo.rotateZ(Math.PI / 2);
  const mountMesh = new THREE.Mesh(mountGeo, mats.chamferMat);
  mountMesh.position.set(0, 0.34, -0.17);
  group.add(mountMesh);

  // Precision milled flat stand base foot
  const footGeo = createExtrudedRoundedBox(1.18, 0.96, 0.036, 0.06, 0.008, 0.008, 4, 16);
  footGeo.rotateX(Math.PI / 2);
  const footMesh = new THREE.Mesh(footGeo, mats.bodyMat);
  footMesh.position.set(0, -0.96, -0.18);
  footMesh.castShadow = true;
  footMesh.receiveShadow = true;
  group.add(footMesh);

  const setScreenBrightness = (brightness: number) => {
    const b = THREE.MathUtils.clamp(brightness, 0.35, 1.5);
    screenMaterial.color.setRGB(b, b, b);
  };

  const root = new THREE.Group();
  root.name = 'StudioDisplayDevice';
  group.position.y = -0.24;
  root.add(group);

  return {
    group: root,
    screenMesh,
    screenMaterial,
    setScreenBrightness,
  };
}
