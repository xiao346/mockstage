import * as THREE from 'three';

export function disposeTexture(texture: THREE.Texture | null | undefined): void {
  if (texture) {
    texture.dispose();
  }
}

function maybeDisposeSlot(
  value: unknown,
  skipTextures?: Set<THREE.Texture>
): void {
  if (value instanceof THREE.Texture) {
    if (!skipTextures || !skipTextures.has(value)) {
      value.dispose();
    }
  }
}

export function disposeMaterial(
  material: THREE.Material | THREE.Material[] | null | undefined,
  skipTextures?: Set<THREE.Texture>
): void {
  if (!material) return;
  const list = Array.isArray(material) ? material : [material];

  for (const mat of list) {
    if (mat instanceof THREE.MeshPhysicalMaterial) {
      maybeDisposeSlot(mat.map, skipTextures);
      maybeDisposeSlot(mat.normalMap, skipTextures);
      maybeDisposeSlot(mat.roughnessMap, skipTextures);
      maybeDisposeSlot(mat.metalnessMap, skipTextures);
      maybeDisposeSlot(mat.bumpMap, skipTextures);
      maybeDisposeSlot(mat.emissiveMap, skipTextures);
      maybeDisposeSlot(mat.alphaMap, skipTextures);
      maybeDisposeSlot(mat.aoMap, skipTextures);
      maybeDisposeSlot(mat.clearcoatMap, skipTextures);
      maybeDisposeSlot(mat.clearcoatNormalMap, skipTextures);
      maybeDisposeSlot(mat.clearcoatRoughnessMap, skipTextures);
      maybeDisposeSlot(mat.sheenColorMap, skipTextures);
      maybeDisposeSlot(mat.iridescenceMap, skipTextures);
      maybeDisposeSlot(mat.anisotropyMap, skipTextures);
      maybeDisposeSlot(mat.envMap, skipTextures);
    } else if (mat instanceof THREE.MeshStandardMaterial) {
      maybeDisposeSlot(mat.map, skipTextures);
      maybeDisposeSlot(mat.normalMap, skipTextures);
      maybeDisposeSlot(mat.roughnessMap, skipTextures);
      maybeDisposeSlot(mat.metalnessMap, skipTextures);
      maybeDisposeSlot(mat.bumpMap, skipTextures);
      maybeDisposeSlot(mat.emissiveMap, skipTextures);
      maybeDisposeSlot(mat.alphaMap, skipTextures);
      maybeDisposeSlot(mat.aoMap, skipTextures);
      maybeDisposeSlot(mat.envMap, skipTextures);
    } else if (mat instanceof THREE.MeshBasicMaterial) {
      maybeDisposeSlot(mat.map, skipTextures);
      maybeDisposeSlot(mat.alphaMap, skipTextures);
      maybeDisposeSlot(mat.aoMap, skipTextures);
      maybeDisposeSlot(mat.envMap, skipTextures);
    }
    mat.dispose();
  }
}

export function disposeObject3D(
  root: THREE.Object3D | null | undefined,
  skipTextures?: Set<THREE.Texture>
): void {
  if (!root) return;

  root.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      obj.geometry.dispose();
      disposeMaterial(obj.material, skipTextures);
      obj.dispose();
    } else if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.Points
    ) {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        disposeMaterial(obj.material, skipTextures);
      }
    }
  });

  root.clear();
}
