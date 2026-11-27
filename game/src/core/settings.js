// settings.js — flight tuning, palette, and world constants for SKYBOUND.
// One job: hold every tunable number so physics, world, and UI stay in sync.

export const FlightTuning = {
  baseSpeed: 22,        // units per second at cruise
  minSpeed: 12,
  maxSpeed: 42,
  accelRate: 18,        // speed change per second while Shift held
  decelRate: 16,        // speed change per second while Space held
  pitchRate: 0.9,       // radians per second at full pitch input
  rollRate: 1.6,        // radians per second at full roll input
  turnRate: 0.85,       // heading change per second at full bank
  maxPitch: 0.55,       // clamp pitch so the plane never loops unintentionally
  maxRoll: 1.05,        // clamp bank angle
  pitchSmoothing: 6.0,  // exponential smoothing factor for pitch
  rollSmoothing: 5.0,   // exponential smoothing factor for roll
  startPosition: { x: 0, y: 14, z: 10 },
  startHeading: 0,      // radians, 0 = facing -Z (north toward rings)
  startSpeed: 24,
};

export const FuelTuning = {
  capacity: 100,
  drainIdle: 0.35,      // fuel per second at cruise
  drainBoost: 1.6,      // extra fuel per second at full throttle
  ringRefill: 18,       // fuel restored per ring pass
  runwayRefillRate: 14, // fuel per second during low pass over runway
  lowFuelWarning: 25,
};

export const HullTuning = {
  capacity: 100,
  waterImpactDamage: 100,
  terrainImpactDamage: 100,
  scrapeDamage: 18,     // grazing terrain without full crash
};

export const MissionTuning = {
  timedDuration: 90,    // seconds for Timed Ring Run
  ringTimeBonus: 6,     // seconds added per ring in timed mode
  ringScore: 1000,
  lowPassScore: 150,
  finishBonus: 2500,
};

export const Palette = {
  sky: 0x64b5f6,
  fog: 0xb3e5fc,
  ocean: 0x35b6d9,
  oceanShallow: 0x2ec4b6,
  sand: 0xffe082,
  grass: 0x66bb6a,
  grassLight: 0xa5d6a7,
  forest: 0x388e3c,
  palmFrond: 0x81c784,
  trunk: 0x8d6e63,
  volcano: 0x8d6e63,
  volcanoDark: 0x6d4c41,
  caldera: 0x795548,
  lava: 0xff6f00,
  smoke: 0xbdbdbd,
  runway: 0x455a64,
  runwayMark: 0xeceff1,
  ring: 0x00e5ff,
  ringHalo: 0x80d8ff,
  ringDone: 0x69f0ae,
  cream: 0xfff8e1,
  red: 0xe53935,
  orange: 0xff6d00,
  cowlGrey: 0x757575,
  spinnerYellow: 0xffeb3b,
  propBrown: 0x3e2723,
  canopyNavy: 0x1a237e,
  gearGrey: 0x424242,
  sun: 0xffd54f,
  fill: 0x90caf9,
  ambient: 0xfff9c4,
  cloud: 0xfff9c4,
};

export const WorldConstants = {
  oceanSize: 600,
  fogDensity: 0.001,
  sunPosition: { x: -55, y: 48, z: -75 },
  fillPosition: { x: 55, y: 22, z: 55 },
  volcanoPosition: { x: -80, z: -150 },
  runwayPosition: { x: 5, z: -15 },
  runwayRotationY: 0.15,
  runwayLength: 40,
  runwayWidth: 8,
  cloudPositions: [
    { x: 30, y: 28, z: -100 },
    { x: -50, y: 32, z: -120 },
    { x: 70, y: 25, z: -60 },
    { x: -20, y: 35, z: -180 },
    { x: 10, y: 30, z: -50 },
    { x: -90, y: 40, z: -100 },
    { x: 50, y: 38, z: -200 },
    { x: -10, y: 27, z: -90 },
  ],
  ringPositions: [
    { x: 0, y: 15, z: -55 },
    { x: 40, y: 18, z: -100 },
    { x: -30, y: 20, z: -120 },
    { x: -60, y: 25, z: -145 },
  ],
  ringRadius: 4.5,
  islandLayout: [
    { x: 0, z: -20, rx: 20, rz: 18, hill: 5, light: false },
    { x: -80, z: -150, rx: 25, rz: 22, hill: 10, light: false },
    { x: 60, z: -80, rx: 10, rz: 9, hill: 3, light: true },
    { x: -40, z: -60, rx: 8, rz: 7, hill: 2.5, light: true },
    { x: 30, z: -200, rx: 18, rz: 15, hill: 7, light: false },
  ],
};

export function clampValue(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerpValue(a, b, t) {
  return a + (b - a) * t;
}
