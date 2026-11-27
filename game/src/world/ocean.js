// ocean.js — turquoise ocean plane with gentle vertex waves.
// One job: build the sea surface and animate it cheaply.

import * as THREE from 'three';
import { Palette, WorldConstants } from '../core/settings.js';

export function buildOcean() {
  const size = WorldConstants.oceanSize;
  const segments = 48;
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshLambertMaterial({ color: Palette.ocean });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 0, -80);
  mesh.name = 'Ocean';
  const basePositions = geometry.attributes.position.array.slice();
  return { mesh, geometry, basePositions, segments };
}

export function animateOcean(ocean, time) {
  // Two summed sines keep the sea alive without a shader or texture fetch.
  const pos = ocean.geometry.attributes.position;
  const base = ocean.basePositions;
  const count = pos.count;
  for (let i = 0; i < count; i++) {
    const x = base[i * 3];
    const z = base[i * 3 + 2];
    const wave = Math.sin(x * 0.06 + time * 0.9) * 0.22 + Math.cos(z * 0.05 + time * 0.7) * 0.18;
    pos.setY(i, wave);
  }
  pos.needsUpdate = true;
  ocean.geometry.computeVertexNormals();
}

export function createOceanGroup() {
  const ocean = buildOcean();
  const group = new THREE.Group();
  group.name = 'OceanGroup';
  group.add(ocean.mesh);
  return { group, ocean };
}
