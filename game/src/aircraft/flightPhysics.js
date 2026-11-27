// flightPhysics.js — arcade auto-forward flight model for SKYBOUND.
// One job: integrate pitch/roll/speed into position, heading, and altitude.

import { FlightTuning, WorldConstants, clampValue } from '../core/settings.js';

export class FlightState {
  constructor() {
    this.position = { x: FlightTuning.startPosition.x, y: FlightTuning.startPosition.y, z: FlightTuning.startPosition.z };
    this.heading = FlightTuning.startHeading; // radians, 0 = -Z
    this.pitch = 0;
    this.roll = 0;
    this.speed = FlightTuning.startSpeed;
    this.verticalSpeed = 0;
    this.throttle = 0.55; // 0..1 derived from speed for fuel/audio
  }
}

export function createFlightState() {
  return new FlightState();
}

export function resetFlightState(state) {
  state.position.x = FlightTuning.startPosition.x;
  state.position.y = FlightTuning.startPosition.y;
  state.position.z = FlightTuning.startPosition.z;
  state.heading = FlightTuning.startHeading;
  state.pitch = 0;
  state.roll = 0;
  state.speed = FlightTuning.startSpeed;
  state.verticalSpeed = 0;
  state.throttle = 0.55;
  return state;
}

export function updateFlightPhysics(state, axes, throttleUp, throttleDown, dt) {
  const step = Math.min(dt, 0.05);
  // Guard: ignore non-finite input so a bad frame never poisons the state.
  const safePitch = Number.isFinite(axes.pitch) ? axes.pitch : 0;
  const safeRoll = Number.isFinite(axes.roll) ? axes.roll : 0;
  axes = { pitch: safePitch, roll: safeRoll };
  // Speed control: Shift accelerates, Space decelerates, otherwise ease to cruise.
  if (throttleUp) state.speed += FlightTuning.accelRate * step;
  else if (throttleDown) state.speed -= FlightTuning.decelRate * step;
  else {
    const cruise = FlightTuning.baseSpeed;
    const diff = cruise - state.speed;
    state.speed += diff * Math.min(1, 0.35 * step);
  }
  state.speed = clampValue(state.speed, FlightTuning.minSpeed, FlightTuning.maxSpeed);
  state.throttle = (state.speed - FlightTuning.minSpeed) / (FlightTuning.maxSpeed - FlightTuning.minSpeed);

  // Pitch and roll with smoothing toward input targets.
  const targetPitch = clampValue(axes.pitch * FlightTuning.maxPitch, -FlightTuning.maxPitch, FlightTuning.maxPitch);
  const targetRoll = clampValue(axes.roll * FlightTuning.maxRoll, -FlightTuning.maxRoll, FlightTuning.maxRoll);
  const pitchBlend = 1 - Math.exp(-FlightTuning.pitchSmoothing * step);
  const rollBlend = 1 - Math.exp(-FlightTuning.rollSmoothing * step);
  state.pitch += (targetPitch - state.pitch) * pitchBlend;
  state.roll += (targetRoll - state.roll) * rollBlend;
  if (Math.abs(axes.pitch) < 0.05) state.pitch *= Math.exp(-1.1 * step);
  if (Math.abs(axes.roll) < 0.05) state.roll *= Math.exp(-1.4 * step);

  // Heading follows bank: roll right turns right.
  state.heading += state.roll * FlightTuning.turnRate * step;

  // Forward vector from heading + pitch.
  const cosPitch = Math.cos(state.pitch);
  const forwardX = Math.sin(state.heading) * cosPitch;
  const forwardZ = -Math.cos(state.heading) * cosPitch;
  const forwardY = Math.sin(state.pitch);
  const prevY = state.position.y;
  state.position.x += forwardX * state.speed * step;
  state.position.z += forwardZ * state.speed * step;
  state.position.y += forwardY * state.speed * step;
  // Gentle lift so level flight holds altitude at cruise.
  state.position.y += (1 - Math.abs(state.pitch)) * 0.6 * step;
  state.verticalSpeed = step > 0 ? (state.position.y - prevY) / step : 0;

  // Soft world bounds: steer back inside the archipelago.
  const bound = 280;
  state.position.x = clampValue(state.position.x, -bound, bound);
  state.position.z = clampValue(state.position.z, -290, 120);
  state.position.y = clampValue(state.position.y, 0.4, 90);
  return state;
}

export function getHeadingDegrees(state) {
  let deg = (state.heading * 180) / Math.PI;
  deg = ((deg % 360) + 360) % 360;
  return Math.round(deg);
}

export function getAltitudeMetres(state) {
  return Math.max(0, Math.round(state.position.y));
}

export function getSpeedKnots(state) {
  return Math.round(state.speed * 3.6);
}

// Terrain height helper shared by physics + camera ground-clamp checks.
export function terrainHeightAt(x, z) {
  let height = 0;
  for (const island of WorldConstants.islandLayout) {
    const dx = (x - island.x) / island.rx;
    const dz = (z - island.z) / island.rz;
    const distSq = dx * dx + dz * dz;
    if (distSq < 1) {
      const falloff = 1 - distSq;
      const h = island.hill * falloff * falloff + 0.6 * falloff;
      if (h > height) height = h;
    }
  }
  // Volcano cone adds height near its center.
  const vx = x - WorldConstants.volcanoPosition.x;
  const vz = z - WorldConstants.volcanoPosition.z;
  const vDist = Math.sqrt(vx * vx + vz * vz);
  if (vDist < 14) {
    const coneH = 28 * (1 - vDist / 14);
    if (coneH > height) height = coneH;
  }
  return height;
}

export function checkGroundCollision(state) {
  const ground = terrainHeightAt(state.position.x, state.position.z);
  const clearance = state.position.y - ground;
  if (state.position.y <= 0.5) return { hit: true, kind: 'water', clearance };
  if (clearance <= 0.4) return { hit: true, kind: 'terrain', clearance };
  if (clearance <= 1.1) return { hit: false, kind: 'scrape', clearance };
  return { hit: false, kind: 'clear', clearance };
}

export function isOverRunwayLowPass(state) {
  const rx = WorldConstants.runwayPosition.x;
  const rz = WorldConstants.runwayPosition.z;
  const dx = state.position.x - rx;
  const dz = state.position.z - rz;
  const along = Math.abs(dz) < WorldConstants.runwayLength / 2;
  const across = Math.abs(dx) < WorldConstants.runwayWidth;
  const low = state.position.y > 1 && state.position.y < 9;
  return along && across && low;
}
