// aircraft.js — Aircraft class tying the visual model to the flight model.
// One job: own flight state + mesh and step them together.

import { buildAircraftModel, spinPropeller, applyFlightPose } from './aircraftModel.js';
import { createFlightState, resetFlightState, updateFlightPhysics } from './flightPhysics.js';

export class Aircraft {
  constructor() {
    const built = buildAircraftModel();
    this.group = built.group;
    this.propGroup = built.propGroup;
    this.flight = createFlightState();
    this.crashed = false;
    applyFlightPose(this.group, this.flight);
  }

  reset() {
    resetFlightState(this.flight);
    this.crashed = false;
    applyFlightPose(this.group, this.flight);
  }

  update(axes, throttleUp, throttleDown, dt) {
    if (this.crashed) return this.flight;
    updateFlightPhysics(this.flight, axes, throttleUp, throttleDown, dt);
    applyFlightPose(this.group, this.flight);
    spinPropeller(this.propGroup, this.flight.speed, dt);
    return this.flight;
  }

  markCrashed() {
    this.crashed = true;
    // Nose-down rest pose so the crash reads clearly.
    this.group.rotation.x = 0.5;
    this.group.rotation.z = 0.35;
  }

  setPose(position, heading, pitch, roll) {
    this.flight.position.x = position.x;
    this.flight.position.y = position.y;
    this.flight.position.z = position.z;
    this.flight.heading = heading;
    this.flight.pitch = pitch;
    this.flight.roll = roll;
    applyFlightPose(this.group, this.flight);
  }
}

export function createAircraft() {
  return new Aircraft();
}
