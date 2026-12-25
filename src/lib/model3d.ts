/**
 * Client-side 3D model parser & geometry analyzer (.stl and .3mf).
 * Uses Three.js loaders with buffer validation inspired by Printventory (MIT License).
 */

import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader.js';
import type { ModelDimensions, ModelFileFormat } from '../types/models';
import { normalsAreMissing, sanitizeStlBuffer } from './stlSanity';

export interface LoadedModelResult {
  group: THREE.Group;
  dimensions: ModelDimensions;
}

function computeMeshVolumeAndTriangles(geometry: THREE.BufferGeometry): {
  volumeMm3: number;
  triangles: number;
} {
  const pos = geometry.getAttribute('position');
  if (!pos) return { volumeMm3: 0, triangles: 0 };

  const index = geometry.getIndex();
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  let signedVolume = 0;
  let triangles = 0;

  if (index) {
    triangles = Math.floor(index.count / 3);
    for (let i = 0; i < index.count; i += 3) {
      v0.fromBufferAttribute(pos, index.getX(i));
      v1.fromBufferAttribute(pos, index.getX(i + 1));
      v2.fromBufferAttribute(pos, index.getX(i + 2));
      cross.crossVectors(v1, v2);
      signedVolume += v0.dot(cross) / 6;
    }
  } else {
    triangles = Math.floor(pos.count / 3);
    for (let i = 0; i < pos.count; i += 3) {
      v0.fromBufferAttribute(pos, i);
      v1.fromBufferAttribute(pos, i + 1);
      v2.fromBufferAttribute(pos, i + 2);
      cross.crossVectors(v1, v2);
      signedVolume += v0.dot(cross) / 6;
    }
  }

  return { volumeMm3: Math.abs(signedVolume), triangles };
}

export function createStandardModelMaterial(colorHex: string, wireframe: boolean): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.42,
    metalness: 0.08,
    wireframe,
    side: THREE.DoubleSide,
  });
}

export async function loadModelFromBlob(
  blob: Blob,
  format: ModelFileFormat,
  colorHex = '#f97316',
  wireframe = false
): Promise<LoadedModelResult> {
  const rawBuffer = await blob.arrayBuffer();
  const rootGroup = new THREE.Group();
  const material = createStandardModelMaterial(colorHex, wireframe);

  if (format === 'stl') {
    const cleanBuffer = sanitizeStlBuffer(rawBuffer);
    const loader = new STLLoader();
    const geometry = loader.parse(cleanBuffer);
    const normalAttr = geometry.getAttribute('normal');
    if (!normalAttr || normalsAreMissing(normalAttr.array)) {
      geometry.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rootGroup.add(mesh);
  } else if (format === '3mf') {
    const loader = new ThreeMFLoader();
    const parsedGroup = loader.parse(rawBuffer);
    parsedGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const geom = mesh.geometry;
        if (geom) {
          const normalAttr = geom.getAttribute('normal');
          if (!normalAttr || normalsAreMissing(normalAttr.array)) {
            geom.computeVertexNormals();
          }
        }
        // Preserve per-part 3MF color if present, otherwise apply studio material
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(() => material.clone());
        } else {
          mesh.material = material.clone();
        }
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    rootGroup.add(parsedGroup);
  } else {
    throw new Error('Este formato no admite previsualización de malla 3D.');
  }

  // Convert CAD Z-up to Three.js Y-up so models rest naturally on the print bed
  rootGroup.rotation.x = -Math.PI / 2;
  rootGroup.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(rootGroup);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center X/Z on bed and sit bottom of model on Y = 0
  rootGroup.position.set(-center.x, -box.min.y, -center.z);
  rootGroup.updateMatrixWorld(true);

  let totalVolumeMm3 = 0;
  let totalTriangles = 0;
  rootGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) {
        const stats = computeMeshVolumeAndTriangles(mesh.geometry);
        totalVolumeMm3 += stats.volumeMm3;
        totalTriangles += stats.triangles;
      }
    }
  });

  // In CAD coordinates: X = width (Three X), Y = depth (Three Z), Z = height (Three Y)
  const dimensions: ModelDimensions = {
    x: Number(size.x.toFixed(1)),
    y: Number(size.z.toFixed(1)),
    z: Number(size.y.toFixed(1)),
    volumeCm3: totalVolumeMm3 > 0 ? Number((totalVolumeMm3 / 1000).toFixed(2)) : undefined,
    triangleCount: totalTriangles,
  };

  return { group: rootGroup, dimensions };
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}
