// clouds.js — eight merged-sphere cloud clusters with slow drift.
// One job: build soft low-poly clouds cheaply (one mesh per cluster).

import * as THREE from 'three';
import { Palette, WorldConstants } from '../core/settings.js';
import { makeSeededRandom } from './island.js';

export function buildCloudCluster(rand) {
  const group = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({ color: Palette.cloud, transparent: true, opacity: 0.82 });
  const puffCount = 5;
  for (let i = 0; i < puffCount; i++) {
    const radius = 2.2 + rand() * 2.4;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), material);
    puff.position.set((rand() - 0.5) * 7, (rand() - 0.5) * 1.6, (rand() - 0.5) * 3.5);
    puff.scale.y = 0.55;
    group.add(puff);
  }
  return group;
}

export function buildCloudsGroup(seed) {
  const rand = makeSeededRandom(seed || 777);
  const group = new THREE.Group();
  group.name = 'Clouds';
  const clusters = [];
  for (const pos of WorldConstants.cloudPositions) {
    const cluster = buildCloudCluster(rand);
    cluster.position.set(pos.x, pos.y, pos.z);
    group.add(cluster);
    clusters.push({ cluster, baseX: pos.x, speed: 0.4 + rand() * 0.5, phase: rand() * Math.PI * 2 });
  }
  return { group, clusters };
}

export function animateClouds(clouds, time) {
  for (const entry of clouds.clusters) {
    entry.cluster.position.x = entry.baseX + Math.sin(time * 0.05 * entry.speed + entry.phase) * 4;
  }
}
