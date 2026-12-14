import * as THREE from 'three';
import { DeviceFinish } from '../schema';

export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

export function createExtrudedRoundedBox(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelSize: number,
  bevelThickness: number,
  bevelSegments = 6,
  curveSegments = 24
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(
    Math.max(0.01, width - bevelSize * 2),
    Math.max(0.01, height - bevelSize * 2),
    Math.max(0.005, radius - bevelSize)
  );
  const innerDepth = Math.max(0.004, depth - bevelThickness * 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments,
  });

  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * ShapeGeometry generates raw world-unit UVs by default.
 * Normalize UVs into [0, 1] x [0, 1] so UI textures map accurately corner-to-corner.
 */
export function createRoundedScreenGeometry(
  width: number,
  height: number,
  radius: number,
  curveSegments = 24
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, curveSegments);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (pos && uv) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, (x + width / 2) / width, (y + height / 2) / height);
    }
    uv.needsUpdate = true;
  }

  return geo;
}

export interface MicroSurfaceMaps {
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * High-frequency isotropic bead-blasted CNC aluminum micro-grain.
 */
export function createBeadBlastedMaps(): MicroSurfaceMaps {
  const size = 256;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (rCtx && bCtx) {
    const rImg = rCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed & 0xffff) / 0xffff;
    };

    for (let i = 0; i < size * size; i++) {
      const n = nextRand();
      const roughVal = Math.round(118 + n * 38);
      const bumpVal = Math.round(110 + n * 36);
      const off = i * 4;
      rImg.data[off] = roughVal;
      rImg.data[off + 1] = roughVal;
      rImg.data[off + 2] = roughVal;
      rImg.data[off + 3] = 255;

      bImg.data[off] = bumpVal;
      bImg.data[off + 1] = bumpVal;
      bImg.data[off + 2] = bumpVal;
      bImg.data[off + 3] = 255;
    }
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);
  bumpMap.needsUpdate = true;

  return { roughnessMap, bumpMap };
}

/**
 * Fine directional brushed titanium micro-grain for Phone rails & chamfers.
 */
export function createBrushedTitaniumMaps(): MicroSurfaceMaps {
  const size = 256;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (rCtx && bCtx) {
    for (let y = 0; y < size; y++) {
      const wave = Math.sin(y * 1.9) * 8 + ((y * 53) % 15);
      const rv = Math.round(114 + wave);
      const bv = Math.round(118 + wave * 0.9);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(0, y, size, 1);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, size, 1);
    }
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.needsUpdate = true;

  return { roughnessMap, bumpMap };
}

export interface FinishMaterialSet {
  bodyMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshPhysicalMaterial;
  chamferMat: THREE.MeshPhysicalMaterial;
  bezelMat: THREE.MeshPhysicalMaterial;
  darkMat: THREE.MeshStandardMaterial;
  glassBackMat: THREE.MeshPhysicalMaterial;
  coverGlassMat: THREE.MeshPhysicalMaterial;
}

export function createFinishMaterials(
  finish: DeviceFinish,
  maps: MicroSurfaceMaps,
  options?: { brushed?: boolean }
): FinishMaterialSet {
  const brushed = options?.brushed ?? false;

  const palette: Record<
    DeviceFinish,
    {
      body: number;
      accent: number;
      chamfer: number;
      metalness: number;
      roughness: number;
      clearcoat: number;
      back: number;
    }
  > = {
    titanium: {
      body: 0x9b968e,
      accent: 0xb0aba2,
      chamfer: 0xc9c4bc,
      metalness: 0.94,
      roughness: 0.28,
      clearcoat: 0.14,
      back: 0x3b3a38,
    },
    obsidian: {
      body: 0x1b1e25,
      accent: 0x262a34,
      chamfer: 0x454c5c,
      metalness: 0.92,
      roughness: 0.26,
      clearcoat: 0.18,
      back: 0x14161c,
    },
    silver: {
      body: 0xd5d8de,
      accent: 0xe3e6ec,
      chamfer: 0xf4f6fa,
      metalness: 0.95,
      roughness: 0.22,
      clearcoat: 0.16,
      back: 0xb8bec8,
    },
    white: {
      body: 0xedeff3,
      accent: 0xdce0e8,
      chamfer: 0xf9fafc,
      metalness: 0.34,
      roughness: 0.2,
      clearcoat: 0.85,
      back: 0xe4e6ec,
    },
  };

  const p = palette[finish];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: p.body,
    metalness: p.metalness,
    roughness: p.roughness,
    roughnessMap: maps.roughnessMap,
    bumpMap: maps.bumpMap,
    bumpScale: brushed ? 0.0018 : 0.0012,
    clearcoat: p.clearcoat,
    clearcoatRoughness: 0.28,
    anisotropy: brushed ? 0.45 : 0.12,
    envMapIntensity: 1.48,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: p.accent,
    metalness: Math.min(1, p.metalness + 0.03),
    roughness: Math.max(0.16, p.roughness - 0.05),
    roughnessMap: maps.roughnessMap,
    clearcoat: 0.22,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.55,
  });

  const chamferMat = new THREE.MeshPhysicalMaterial({
    color: p.chamfer,
    metalness: 0.98,
    roughness: 0.12,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.75,
  });

  const bezelMat = new THREE.MeshPhysicalMaterial({
    color: 0x07080b,
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.52,
    reflectivity: 0.92,
    envMapIntensity: 1.15,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x13151b,
    metalness: 0.42,
    roughness: 0.56,
    envMapIntensity: 0.75,
  });

  const glassBackMat = new THREE.MeshPhysicalMaterial({
    color: p.back,
    metalness: 0.06,
    roughness: 0.32,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    ior: 1.5,
    envMapIntensity: 1.12,
  });

  const coverGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.055,
    roughness: 0.035,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    ior: 1.52,
    reflectivity: 0.95,
    envMapIntensity: 1.38,
    depthWrite: false,
  });

  return {
    bodyMat,
    accentMat,
    chamferMat,
    bezelMat,
    darkMat,
    glassBackMat,
    coverGlassMat,
  };
}

export function createIridescentLensMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x050914,
    metalness: 0.2,
    roughness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.85,
    iridescenceIOR: 1.42,
    iridescenceThicknessRange: [180, 420],
    envMapIntensity: 1.85,
  });
}

export function createScreenMaterial(
  initialTexture?: THREE.Texture | null
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map: initialTexture ?? null,
    color: 0xffffff,
    toneMapped: false,
  });
}
