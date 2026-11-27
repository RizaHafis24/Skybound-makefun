// island.js — five tropical islands, runway, and instanced trees.
// One job: build landforms + vegetation with a low draw-call budget.

import * as THREE from 'three';
import { Palette, WorldConstants } from '../core/settings.js';

// Small deterministic PRNG so layouts are stable between loads.
export function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildIslandMesh(island) {
  const group = new THREE.Group();
  // Sand base: flattened cylinder slightly wider than the hill.
  const sandGeo = new THREE.CylinderGeometry(1, 1.15, 1.2, 18);
  const sandMat = new THREE.MeshLambertMaterial({ color: Palette.sand });
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.scale.set(island.rx + 1.2, 1, island.rz + 1.2);
  sand.position.set(island.x, 0.2, island.z);
  group.add(sand);
  // Grass hill: low cone.
  const hillGeo = new THREE.ConeGeometry(1, island.hill, 16);
  const hillMat = new THREE.MeshLambertMaterial({ color: island.light ? Palette.grassLight : Palette.grass });
  const hill = new THREE.Mesh(hillGeo, hillMat);
  hill.scale.set(island.rx, 1, island.rz);
  hill.position.set(island.x, island.hill / 2 + 0.3, island.z);
  group.add(hill);
  return group;
}

export function buildRunway() {
  const group = new THREE.Group();
  group.name = 'Runway';
  const asphalt = new THREE.Mesh(
    new THREE.BoxGeometry(WorldConstants.runwayWidth, 0.12, WorldConstants.runwayLength),
    new THREE.MeshLambertMaterial({ color: Palette.runway })
  );
  asphalt.position.set(WorldConstants.runwayPosition.x, 0.9, WorldConstants.runwayPosition.z);
  asphalt.rotation.y = WorldConstants.runwayRotationY;
  group.add(asphalt);
  // Centre-line markings + threshold bars.
  const markMat = new THREE.MeshBasicMaterial({ color: Palette.runwayMark });
  for (let i = 0; i < 5; i++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 4), markMat);
    const localZ = -14 + i * 7;
    const cosR = Math.cos(WorldConstants.runwayRotationY);
    const sinR = Math.sin(WorldConstants.runwayRotationY);
    mark.position.set(
      WorldConstants.runwayPosition.x + localZ * sinR,
      0.98,
      WorldConstants.runwayPosition.z + localZ * cosR
    );
    mark.rotation.y = WorldConstants.runwayRotationY;
    group.add(mark);
  }
  return group;
}

export function buildInstancedTrees(rand) {
  const group = new THREE.Group();
  group.name = 'Trees';
  // Collect placements first, then fill InstancedMeshes (2 draw calls total).
  const pineSpots = [];
  const palmSpots = [];
  for (const island of WorldConstants.islandLayout) {
    const count = Math.round(island.rx * 1.4);
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const radiusT = Math.sqrt(rand()) * 0.8;
      const x = island.x + Math.cos(angle) * island.rx * radiusT;
      const z = island.z + Math.sin(angle) * island.rz * radiusT;
      // Keep the runway strip clear on the main island.
      if (island.x === 0 && Math.abs(x - WorldConstants.runwayPosition.x) < 7 && Math.abs(z - WorldConstants.runwayPosition.z) < 22) continue;
      const hillT = 1 - radiusT * radiusT;
      const y = island.hill * hillT * hillT + 0.6 * hillT + 0.3;
      if (rand() < 0.45) palmSpots.push({ x, y, z, h: 1.8 + rand() * 1.4, rot: rand() * Math.PI * 2 });
      else pineSpots.push({ x, y, z, h: 1.5 + rand() * 1.2, rot: rand() * Math.PI * 2 });
    }
  }
  const dummy = new THREE.Object3D();
  // Pine trunks + canopies as two instanced meshes.
  if (pineSpots.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.1, 1, 5);
    const trunkMat = new THREE.MeshLambertMaterial({ color: Palette.trunk });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineSpots.length);
    const canopyGeo = new THREE.ConeGeometry(0.45, 0.75, 5);
    const canopyMat = new THREE.MeshLambertMaterial({ color: Palette.forest });
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, pineSpots.length);
    pineSpots.forEach((spot, idx) => {
      dummy.position.set(spot.x, spot.y + spot.h * 0.3, spot.z);
      dummy.scale.set(1, spot.h * 0.6, 1);
      dummy.rotation.set(0, spot.rot, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(spot.x, spot.y + spot.h * 0.62, spot.z);
      dummy.scale.set(spot.h, spot.h, spot.h);
      dummy.updateMatrix();
      canopies.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    group.add(trunks, canopies);
  }
  // Palms: trunk instanced + frond star instanced.
  if (palmSpots.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.07, 0.1, 1, 5);
    const trunkMat = new THREE.MeshLambertMaterial({ color: Palette.trunk });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmSpots.length);
    const frondGeo = new THREE.BoxGeometry(1.2, 0.07, 0.25);
    const frondMat = new THREE.MeshLambertMaterial({ color: Palette.palmFrond });
    const fronds = new THREE.InstancedMesh(frondGeo, frondMat, palmSpots.length * 6);
    palmSpots.forEach((spot, idx) => {
      dummy.position.set(spot.x, spot.y + spot.h / 2, spot.z);
      dummy.scale.set(1, spot.h, 1);
      dummy.rotation.set(0, spot.rot, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2 + spot.rot;
        dummy.position.set(spot.x + Math.cos(a) * 0.5, spot.y + spot.h + 0.05, spot.z + Math.sin(a) * 0.5);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0.5 * Math.sin(a), -a, 0.5 * Math.cos(a));
        dummy.updateMatrix();
        fronds.setMatrixAt(idx * 6 + f, dummy.matrix);
      }
    });
    trunks.instanceMatrix.needsUpdate = true;
    fronds.instanceMatrix.needsUpdate = true;
    group.add(trunks, fronds);
  }
  return group;
}

export function buildIslandsGroup(seed) {
  const rand = makeSeededRandom(seed || 12345);
  const group = new THREE.Group();
  group.name = 'Islands';
  for (const island of WorldConstants.islandLayout) group.add(buildIslandMesh(island));
  group.add(buildRunway());
  group.add(buildInstancedTrees(rand));
  return group;
}
