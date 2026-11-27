// checkpoint.js — cyan checkpoint rings, pass detection, next-ring guidance.
// One job: own the ring course state and tell the HUD where to point next.

import * as THREE from 'three';
import { Palette, WorldConstants } from '../core/settings.js';

export class CheckpointCourse {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'CheckpointRings';
    this.rings = [];
    this.nextIndex = 0;
    this.buildRings();
  }

  buildRings() {
    const positions = WorldConstants.ringPositions;
    positions.forEach((pos, index) => {
      const ringGroup = new THREE.Group();
      ringGroup.position.set(pos.x, pos.y, pos.z);
      // Face the ring toward the next ring (or north for the last one).
      const next = positions[index + 1];
      if (next) ringGroup.lookAt(next.x, next.y, next.z);
      else ringGroup.lookAt(pos.x - 20, pos.y, pos.z - 20);
      const torusMat = new THREE.MeshBasicMaterial({ color: Palette.ring });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(WorldConstants.ringRadius, 0.28, 10, 28), torusMat);
      ringGroup.add(torus);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(WorldConstants.ringRadius + 0.7, 0.5, 8, 28),
        new THREE.MeshBasicMaterial({ color: Palette.ringHalo, transparent: true, opacity: 0.3 })
      );
      ringGroup.add(halo);
      // Two small pylons so rings read as gates, not floating hoops.
      const pylonMat = new THREE.MeshLambertMaterial({ color: Palette.runway });
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 0.35), pylonMat);
        pylon.position.set(side * WorldConstants.ringRadius, -WorldConstants.ringRadius - 0.6, 0);
        ringGroup.add(pylon);
      }
      this.group.add(ringGroup);
      this.rings.push({ group: ringGroup, torus, halo, position: { ...pos }, passed: false, prevSide: null });
    });
    this.refreshRingColors(0);
  }

  reset() {
    this.nextIndex = 0;
    for (const ring of this.rings) {
      ring.passed = false;
      ring.prevSide = null;
    }
    this.refreshRingColors(0);
  }

  refreshRingColors(time) {
    this.rings.forEach((ring, index) => {
      if (ring.passed) {
        ring.torus.material.color.setHex(Palette.ringDone);
        ring.halo.visible = false;
      } else if (index === this.nextIndex) {
        const pulse = 0.75 + Math.sin(time * 4) * 0.25;
        ring.torus.material.color.setHex(Palette.ring);
        ring.halo.visible = true;
        ring.halo.material.opacity = 0.22 + pulse * 0.18;
        const s = 1 + Math.sin(time * 3) * 0.03;
        ring.group.scale.set(s, s, s);
      } else {
        ring.torus.material.color.setHex(Palette.ringHalo);
        ring.halo.visible = false;
        ring.group.scale.set(1, 1, 1);
      }
    });
  }

  // Returns the ring index passed this frame, or -1. Capture radius is generous
  // (ring radius + margin) so near-threads still feel fair at arcade speeds.
  checkPass(flightState) {
    if (this.nextIndex >= this.rings.length) return -1;
    const ring = this.rings[this.nextIndex];
    const p = flightState.position;
    const dx = p.x - ring.position.x;
    const dy = p.y - ring.position.y;
    const dz = p.z - ring.position.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    // Generous capture: within ring radius + margin counts as threading it.
    if (dist < WorldConstants.ringRadius + 1.2) {
      ring.passed = true;
      const passedIndex = this.nextIndex;
      this.nextIndex += 1;
      this.refreshRingColors(0);
      return passedIndex;
    }
    return -1;
  }

  getNextRingPosition() {
    if (this.nextIndex >= this.rings.length) return null;
    return this.rings[this.nextIndex].position;
  }

  getPassedCount() {
    return this.rings.filter((r) => r.passed).length;
  }

  getTotalCount() {
    return this.rings.length;
  }

  isComplete() {
    return this.nextIndex >= this.rings.length;
  }

  // Bearing from aircraft to next ring, for the HUD arrow (radians relative to heading).
  getRelativeBearing(flightState) {
    const target = this.getNextRingPosition();
    if (!target) return null;
    const dx = target.x - flightState.position.x;
    const dz = target.z - flightState.position.z;
    const worldBearing = Math.atan2(dx, -dz);
    let rel = worldBearing - flightState.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const distance = Math.sqrt(dx * dx + dz * dz + Math.pow(target.y - flightState.position.y, 2));
    return { relative: rel, distance: Math.round(distance) };
  }

  update(time) {
    this.refreshRingColors(time);
    // Slow spin on the active ring halo for life.
    const active = this.rings[this.nextIndex];
    if (active) active.halo.rotation.z = time * 0.6;
  }
}

export function createCheckpointCourse() {
  return new CheckpointCourse();
}
