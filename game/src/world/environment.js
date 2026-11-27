// environment.js — sky, fog, lights, and the volcano landmark.
// One job: set the bright tropical mood and build the volcano cone.

import * as THREE from 'three';
import { Palette, WorldConstants } from '../core/settings.js';

export function setupSceneAtmosphere(scene) {
  scene.background = new THREE.Color(Palette.sky);
  scene.fog = new THREE.FogExp2(Palette.fog, WorldConstants.fogDensity);
}

export function buildLights() {
  const group = new THREE.Group();
  group.name = 'Lights';
  const sun = new THREE.DirectionalLight(Palette.sun, 3.0);
  sun.position.set(WorldConstants.sunPosition.x, WorldConstants.sunPosition.y, WorldConstants.sunPosition.z);
  group.add(sun);
  const fill = new THREE.DirectionalLight(Palette.fill, 1.0);
  fill.position.set(WorldConstants.fillPosition.x, WorldConstants.fillPosition.y, WorldConstants.fillPosition.z);
  group.add(fill);
  const ambient = new THREE.AmbientLight(Palette.ambient, 1.2);
  group.add(ambient);
  return group;
}

export function buildVolcano() {
  const group = new THREE.Group();
  group.name = 'Volcano';
  const vx = WorldConstants.volcanoPosition.x;
  const vz = WorldConstants.volcanoPosition.z;
  // Main cone.
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(2, 14, 28, 8),
    new THREE.MeshLambertMaterial({ color: Palette.volcano })
  );
  cone.position.set(vx, 14, vz);
  group.add(cone);
  // Rocky patches at mid-height.
  const patchMat = new THREE.MeshLambertMaterial({ color: Palette.volcanoDark });
  const patchAngles = [0.4, 1.3, 2.2, 3.1, 4.0, 5.0];
  for (const a of patchAngles) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 5), patchMat);
    const r = 7.5;
    patch.position.set(vx + Math.cos(a) * r, 12 + Math.sin(a * 2) * 2, vz + Math.sin(a) * r);
    group.add(patch);
  }
  // Caldera rim + lava pool (Basic material so lava always glows).
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.4, 8, 16),
    new THREE.MeshLambertMaterial({ color: Palette.caldera })
  );
  rim.position.set(vx, 28, vz);
  rim.rotation.x = Math.PI / 2;
  group.add(rim);
  const lava = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 16),
    new THREE.MeshBasicMaterial({ color: Palette.lava })
  );
  lava.position.set(vx, 27.6, vz);
  lava.rotation.x = -Math.PI / 2;
  group.add(lava);
  // Smoke column: stacked translucent spheres.
  const smokeGroup = new THREE.Group();
  smokeGroup.name = 'VolcanoSmoke';
  for (let i = 0; i < 12; i++) {
    const radius = 0.8 + (i / 12) * 0.9;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 7, 6),
      new THREE.MeshLambertMaterial({ color: Palette.smoke, transparent: true, opacity: 0.55 + (i % 3) * 0.07 })
    );
    puff.position.set(vx + Math.sin(i * 1.7) * 0.7, 29 + i * 1.35, vz + Math.cos(i * 1.3) * 0.7);
    smokeGroup.add(puff);
  }
  group.add(smokeGroup);
  return { group, smokeGroup };
}

export function animateVolcanoSmoke(smokeGroup, time) {
  smokeGroup.children.forEach((puff, i) => {
    puff.position.y = 29 + i * 1.35 + Math.sin(time * 0.6 + i * 0.8) * 0.35;
    const s = 1 + Math.sin(time * 0.5 + i) * 0.06;
    puff.scale.set(s, s, s);
  });
}

export function buildEnvironmentGroup() {
  const group = new THREE.Group();
  group.name = 'Environment';
  group.add(buildLights());
  const volcano = buildVolcano();
  group.add(volcano.group);
  return { group, smokeGroup: volcano.smokeGroup };
}
