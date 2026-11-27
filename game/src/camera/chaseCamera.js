// chaseCamera.js — smooth chase camera that never fights the pilot.
// One job: follow behind the aircraft with lag, look ahead, widen FOV with speed.

import * as THREE from 'three';
import { clampValue } from '../core/settings.js';

export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.currentPosition = new THREE.Vector3(0, 18, 22);
    this.currentLookAt = new THREE.Vector3(0, 14, -30);
    this.baseFov = 58;
    this.initialized = false;
  }

  reset(flightState) {
    const back = new THREE.Vector3(Math.sin(flightState.heading), 0, Math.cos(flightState.heading));
    this.currentPosition.set(
      flightState.position.x - back.x * 11,
      flightState.position.y + 3.2,
      flightState.position.z - back.z * 11
    );
    this.currentLookAt.set(flightState.position.x, flightState.position.y + 0.5, flightState.position.z - 18);
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.initialized = true;
  }

  update(flightState, dt) {
    const step = Math.min(dt, 0.05);
    // Never let a huge frame delta snap the camera; lag is a feature here.
    const heading = flightState.heading;
    // Desired point: 11 units behind, 3.2 above, pulled slightly into the turn.
    const backX = Math.sin(heading);
    const backZ = Math.cos(heading);
    const desiredX = flightState.position.x - backX * 11;
    const desiredY = flightState.position.y + 3.2 - flightState.pitch * 2.0;
    const desiredZ = flightState.position.z - backZ * 11;
    if (!this.initialized) this.reset(flightState);
    const posBlend = 1 - Math.exp(-3.4 * step);
    this.currentPosition.x += (desiredX - this.currentPosition.x) * posBlend;
    this.currentPosition.y += (desiredY - this.currentPosition.y) * posBlend;
    this.currentPosition.z += (desiredZ - this.currentPosition.z) * posBlend;
    // Keep camera above water/terrain so it never clips through ground.
    if (this.currentPosition.y < 2.2) this.currentPosition.y = 2.2;

    // Look ahead of the nose, biased toward the flight direction.
    const aheadX = flightState.position.x + Math.sin(heading) * 16;
    const aheadY = flightState.position.y + Math.sin(flightState.pitch) * 8 + 0.4;
    const aheadZ = flightState.position.z - Math.cos(heading) * 16;
    const lookBlend = 1 - Math.exp(-4.5 * step);
    this.currentLookAt.x += (aheadX - this.currentLookAt.x) * lookBlend;
    this.currentLookAt.y += (aheadY - this.currentLookAt.y) * lookBlend;
    this.currentLookAt.z += (aheadZ - this.currentLookAt.z) * lookBlend;

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    // FOV kick with speed for a sense of pace.
    const speedT = clampValue((flightState.speed - 12) / 30, 0, 1);
    const targetFov = this.baseFov + speedT * 10;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 3 * step);
    this.camera.updateProjectionMatrix();
  }

  snapToPreset(position, lookAt, fov) {
    this.camera.position.set(position.x, position.y, position.z);
    this.camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.currentPosition.set(position.x, position.y, position.z);
    this.currentLookAt.set(lookAt.x, lookAt.y, lookAt.z);
    this.initialized = true;
  }
}

export function createChaseCamera(camera) {
  return new ChaseCamera(camera);
}
