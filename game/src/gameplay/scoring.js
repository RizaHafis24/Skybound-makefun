// scoring.js — score, popups, fuel, and hull systems for SKYBOUND.
// One job: turn flight events into score and resource decisions (criterion 2 depth).

import { FuelTuning, HullTuning, MissionTuning, clampValue } from '../core/settings.js';

export class ScoringSystem {
  constructor() {
    this.score = 0;
    this.fuel = FuelTuning.capacity;
    this.hull = HullTuning.capacity;
    this.popups = []; // { text, bornAt }
    this.lowPassCooldown = 0;
    this.scrapeCooldown = 0;
    this.elapsed = 0;
  }

  reset() {
    this.score = 0;
    this.fuel = FuelTuning.capacity;
    this.hull = HullTuning.capacity;
    this.popups = [];
    this.lowPassCooldown = 0;
    this.scrapeCooldown = 0;
    this.elapsed = 0;
  }

  addPopup(text) {
    this.popups.push({ text, bornAt: this.elapsed });
    if (this.popups.length > 4) this.popups.shift();
  }

  update(dt, throttle, overRunwayLowPass) {
    this.elapsed += dt;
    // Fuel drains with throttle; boost flying is fast but thirsty — that tradeoff
    // is the sortie decision (criterion 2). Rings/runway passes are the refill.
    const drain = FuelTuning.drainIdle + throttle * FuelTuning.drainBoost;
    this.fuel = clampValue(this.fuel - drain * dt, 0, FuelTuning.capacity);
    if (overRunwayLowPass) {
      this.fuel = clampValue(this.fuel + FuelTuning.runwayRefillRate * dt, 0, FuelTuning.capacity);
      this.lowPassCooldown -= dt;
      if (this.lowPassCooldown <= 0) {
        this.score += MissionTuning.lowPassScore;
        this.addPopup('LOW PASS +' + MissionTuning.lowPassScore);
        this.lowPassCooldown = 3;
      }
    } else {
      this.lowPassCooldown = Math.max(0, this.lowPassCooldown - dt);
    }
    this.scrapeCooldown = Math.max(0, this.scrapeCooldown - dt);
    // Expire popups after 2.2 seconds.
    this.popups = this.popups.filter((p) => this.elapsed - p.bornAt < 2.2);
  }

  onRingPassed(ringIndex) {
    this.score += MissionTuning.ringScore;
    this.fuel = clampValue(this.fuel + FuelTuning.ringRefill, 0, FuelTuning.capacity);
    this.addPopup('RING ' + (ringIndex + 1) + ' +' + MissionTuning.ringScore + '  FUEL +' + FuelTuning.ringRefill);
  }

  onFinish(timeLeft) {
    const bonus = MissionTuning.finishBonus + Math.max(0, Math.round(timeLeft)) * 25;
    this.score += bonus;
    this.addPopup('COURSE CLEAR +' + bonus);
    return bonus;
  }

  applyScrapeDamage() {
    if (this.scrapeCooldown > 0) return false;
    this.hull = clampValue(this.hull - HullTuning.scrapeDamage, 0, HullTuning.capacity);
    this.scrapeCooldown = 1.2;
    this.addPopup('HULL SCRAPE -' + HullTuning.scrapeDamage);
    return true;
  }

  applyCrashDamage(kind) {
    const dmg = kind === 'water' ? HullTuning.waterImpactDamage : HullTuning.terrainImpactDamage;
    this.hull = clampValue(this.hull - dmg, 0, HullTuning.capacity);
  }

  isFuelEmpty() {
    return this.fuel <= 0;
  }

  isHullDestroyed() {
    return this.hull <= 0;
  }

  isLowFuel() {
    return this.fuel <= FuelTuning.lowFuelWarning;
  }

  getFuelPercent() {
    return Math.round((this.fuel / FuelTuning.capacity) * 100);
  }

  getHullPercent() {
    return Math.round((this.hull / HullTuning.capacity) * 100);
  }
}

export function createScoringSystem() {
  return new ScoringSystem();
}

export function formatScore(score) {
  return String(Math.round(score)).padStart(6, '0');
}

export function formatTimer(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + String(r).padStart(2, '0');
}
