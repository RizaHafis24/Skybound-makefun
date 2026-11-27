// aircraftModel.js — low-poly prop plane built from primitives per design.md.
// One job: construct the aircraft mesh group and spin its propeller.

import * as THREE from 'three';
import { Palette } from '../core/settings.js';

function makeMaterial(hex, roughness) {
  return new THREE.MeshLambertMaterial({ color: hex });
}

function addBox(group, w, h, d, hex, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMaterial(hex));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function addCylinder(group, rTop, rBottom, height, segments, hex, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, height, segments), makeMaterial(hex));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

export function buildAircraftModel() {
  const group = new THREE.Group();
  group.name = 'SkyboundAircraft';

  // Fuselage + accent stripes.
  addBox(group, 1.1, 0.9, 5.0, Palette.cream, 0, 0, 0);
  addBox(group, 1.12, 0.18, 4.0, Palette.red, 0, 0.08, -0.1);
  addBox(group, 1.12, 0.12, 3.5, Palette.orange, 0, -0.3, -0.2);

  // Nose cowling (rotated cylinder facing -Z) + spinner cone + prop hub.
  const cowl = addCylinder(group, 0.52, 0.56, 0.9, 12, Palette.cowlGrey, 0, 0, -2.9);
  cowl.rotation.x = Math.PI / 2;
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 12), makeMaterial(Palette.spinnerYellow));
  spinner.position.set(0, 0, -3.55);
  spinner.rotation.x = -Math.PI / 2;
  group.add(spinner);

  // Propeller: two blades on a hub group so spin is one rotation.
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0, -3.1);
  const bladeGeo = new THREE.BoxGeometry(0.12, 1.5, 0.04);
  const bladeMat = makeMaterial(Palette.propBrown);
  const bladeA = new THREE.Mesh(bladeGeo, bladeMat);
  const bladeB = new THREE.Mesh(bladeGeo, bladeMat);
  bladeB.rotation.z = Math.PI / 2;
  propGroup.add(bladeA, bladeB);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), makeMaterial(Palette.cowlGrey));
  propGroup.add(hub);
  group.add(propGroup);

  // Main wing + red leading edge.
  addBox(group, 7.0, 0.14, 1.4, Palette.cream, 0, -0.05, 0.2);
  addBox(group, 7.0, 0.15, 0.12, Palette.red, 0, -0.05, -0.44);
  // Wing tips in orange for readability at distance.
  addBox(group, 0.5, 0.16, 1.4, Palette.orange, -3.3, -0.05, 0.2);
  addBox(group, 0.5, 0.16, 1.4, Palette.orange, 3.3, -0.05, 0.2);

  // Tail: horizontal stabilizer, vertical fin + red accent.
  addBox(group, 3.2, 0.1, 0.8, Palette.cream, 0, 0.05, 2.1);
  addBox(group, 0.1, 1.0, 1.0, Palette.cream, 0, 0.55, 2.0);
  addBox(group, 0.12, 1.0, 0.18, Palette.red, 0, 0.55, 2.42);

  // Cockpit canopy (flattened hemisphere) + orange frame.
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: Palette.canopyNavy, transparent: true, opacity: 0.85 })
  );
  canopy.scale.set(0.9, 0.7, 1.1);
  canopy.position.set(0, 0.42, -0.6);
  group.add(canopy);
  addBox(group, 0.92, 0.08, 1.1, Palette.orange, 0, 0.44, -0.6);

  // Landing gear: two struts + wheels, tail wheel.
  for (const side of [-0.9, 0.9]) {
    addBox(group, 0.08, 0.5, 0.06, Palette.gearGrey, side, -0.55, 0.3);
    const wheel = addCylinder(group, 0.18, 0.18, 0.1, 10, Palette.gearGrey, side, -0.82, 0.3);
    wheel.rotation.z = Math.PI / 2;
  }
  const tailWheel = addCylinder(group, 0.1, 0.1, 0.07, 8, Palette.gearGrey, 0, -0.6, 2.3);
  tailWheel.rotation.z = Math.PI / 2;

  // Exhaust stacks.
  for (const side of [-0.5, 0.5]) {
    const stack = addCylinder(group, 0.04, 0.05, 0.3, 6, Palette.orange, side, -0.15, -2.4);
    stack.rotation.z = side > 0 ? 0.5 : -0.5;
  }

  return { group, propGroup };
}

export function spinPropeller(propGroup, speed, dt) {
  if (!propGroup) return;
  propGroup.rotation.z += (14 + speed * 0.9) * dt;
}

export function applyFlightPose(group, flightState) {
  group.position.set(flightState.position.x, flightState.position.y, flightState.position.z);
  group.rotation.set(0, 0, 0);
  group.rotation.order = 'YXZ'; // yaw, then pitch, then roll — matches the flight model
  group.rotation.y = flightState.heading;
  group.rotation.x = -flightState.pitch;
  group.rotation.z = flightState.roll;
}
