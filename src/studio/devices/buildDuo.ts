import * as THREE from 'three';
import { DeviceFinish } from '../schema';
import { buildLaptop } from './buildLaptop';
import { buildPhone } from './buildPhone';

export interface DuoHandle {
  group: THREE.Group;
  primaryScreenMesh: THREE.Mesh;
  secondaryScreenMesh: THREE.Mesh;
  primaryScreenMaterial: THREE.MeshBasicMaterial;
  secondaryScreenMaterial: THREE.MeshBasicMaterial;
  setLidAngle: (deg: number) => void;
  setDuoSpread: (spread: number) => void;
  setDynamicIsland: (visible: boolean) => void;
  setScreenBrightness: (brightness: number) => void;
  setScreenBleed: (color: THREE.Color, screenBrightness: number) => void;
}

export function buildDuo(
  finish: DeviceFinish,
  primaryTexture?: THREE.Texture | null,
  secondaryTexture?: THREE.Texture | null
): DuoHandle {
  const group = new THREE.Group();
  group.name = 'DuoDevice';

  const laptop = buildLaptop(finish, primaryTexture);
  const phone = buildPhone(finish, secondaryTexture);

  phone.group.scale.setScalar(0.74);

  group.add(laptop.group);
  group.add(phone.group);

  const setDuoSpread = (spread: number) => {
    const s = THREE.MathUtils.clamp(spread, 0, 1);
    laptop.group.position.set(-0.56 - s * 0.34, 0, -0.06);
    laptop.group.rotation.y = THREE.MathUtils.degToRad(5 + s * 5);

    phone.group.position.set(1.16 + s * 0.62, -0.06 + s * 0.08, 0.72 + s * 0.24);
    phone.group.rotation.set(
      THREE.MathUtils.degToRad(-3),
      THREE.MathUtils.degToRad(-12 - s * 8),
      THREE.MathUtils.degToRad(1.5 + s * 2)
    );
  };

  setDuoSpread(0.45);

  return {
    group,
    primaryScreenMesh: laptop.screenMesh,
    secondaryScreenMesh: phone.screenMesh,
    primaryScreenMaterial: laptop.screenMaterial,
    secondaryScreenMaterial: phone.screenMaterial,
    setLidAngle: laptop.setLidAngle,
    setDuoSpread,
    setDynamicIsland: phone.setDynamicIsland,
    setScreenBrightness: (brightness: number) => {
      laptop.setScreenBrightness(brightness);
      phone.setScreenBrightness(brightness);
    },
    setScreenBleed: (color: THREE.Color, screenBrightness: number) => {
      laptop.setScreenBleed(color, screenBrightness);
    },
  };
}
