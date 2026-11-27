// hud.js — flight instruments: altitude, speed, heading, score, fuel, hull.
// One job: keep every instrument lit and readable while flying (criterion 1 + 4).

import { getAltitudeMetres, getHeadingDegrees, getSpeedKnots } from '../aircraft/flightPhysics.js';
import { formatScore, formatTimer } from '../gameplay/scoring.js';

export class Hud {
  constructor(root) {
    this.root = root;
    this.altEl = root.querySelector('#hud-alt');
    this.spdEl = root.querySelector('#hud-spd');
    this.hdgEl = root.querySelector('#hud-hdg');
    this.scoreEl = root.querySelector('#hud-score');
    this.timerEl = root.querySelector('#hud-timer');
    this.timerLabelEl = root.querySelector('#hud-timer-label');
    this.ringsEl = root.querySelector('#hud-rings');
    this.fuelBarEl = root.querySelector('#hud-fuel-bar');
    this.fuelTextEl = root.querySelector('#hud-fuel-text');
    this.hullBarEl = root.querySelector('#hud-hull-bar');
    this.hullTextEl = root.querySelector('#hud-hull-text');
    this.arrowEl = root.querySelector('#hud-arrow');
    this.distEl = root.querySelector('#hud-dist');
    this.popupEl = root.querySelector('#hud-popup');
    this.warningEl = root.querySelector('#hud-warning');
    this.lastPopupCount = 0;
  }

  show() {
    this.root.classList.add('visible');
  }

  hide() {
    this.root.classList.remove('visible');
  }

  update(flightState, scoring, mission, course) {
    // Every instrument updates every frame — a frozen needle reads as broken.
    this.altEl.textContent = getAltitudeMetres(flightState) + ' m';
    this.spdEl.textContent = getSpeedKnots(flightState) + ' kt';
    const hdg = getHeadingDegrees(flightState);
    this.hdgEl.textContent = String(hdg).padStart(3, '0') + '°';
    this.scoreEl.textContent = formatScore(scoring.score);
    this.timerLabelEl.textContent = mission.getTimerLabel();
    this.timerEl.textContent = formatTimer(mission.getTimerSeconds());
    this.ringsEl.textContent = course.getPassedCount() + ' / ' + course.getTotalCount();
    const fuelPct = scoring.getFuelPercent();
    const hullPct = scoring.getHullPercent();
    this.fuelBarEl.style.width = fuelPct + '%';
    this.fuelTextEl.textContent = 'FUEL ' + fuelPct + '%';
    this.fuelBarEl.classList.toggle('low', scoring.isLowFuel());
    this.hullBarEl.style.width = hullPct + '%';
    this.hullTextEl.textContent = 'HULL ' + hullPct + '%';
    this.hullBarEl.classList.toggle('low', hullPct <= 35);
    // Next-ring arrow + distance.
    const bearing = course.getRelativeBearing(flightState);
    if (bearing) {
      const deg = (bearing.relative * 180) / Math.PI;
      this.arrowEl.style.transform = 'rotate(' + deg + 'deg)';
      this.distEl.textContent = 'RING ' + (course.nextIndex + 1) + ' · ' + bearing.distance + ' m';
      this.arrowEl.style.opacity = '1';
    } else {
      this.distEl.textContent = 'COURSE CLEAR';
      this.arrowEl.style.opacity = '0.25';
    }
    // Score popups: show the newest, fade with age handled by CSS class.
    if (scoring.popups.length > 0) {
      const latest = scoring.popups[scoring.popups.length - 1];
      if (scoring.popups.length !== this.lastPopupCount || this.popupEl.textContent !== latest.text) {
        this.popupEl.textContent = latest.text;
        this.popupEl.classList.remove('pop');
        void this.popupEl.offsetWidth;
        this.popupEl.classList.add('pop');
      }
    }
    this.lastPopupCount = scoring.popups.length;
    // Warnings.
    if (scoring.isFuelEmpty()) this.warningEl.textContent = 'FUEL EMPTY — GLIDE TO A RING OR RUNWAY';
    else if (scoring.isLowFuel()) this.warningEl.textContent = 'LOW FUEL — THREAD A RING OR LOW-PASS THE RUNWAY';
    else if (hullPct <= 35) this.warningEl.textContent = 'HULL CRITICAL — FLY GENTLE';
    else this.warningEl.textContent = '';
  }

  setShotValues(flightState, scoring, mission, course) {
    // Shot mode uses the same update path with posed state; nothing special needed.
    this.update(flightState, scoring, mission, course);
  }
}

export function createHud(root) {
  return new Hud(root);
}

export function headingToCompassPoint(degrees) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(degrees / 45) % 8];
}
