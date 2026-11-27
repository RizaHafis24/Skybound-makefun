// mission.js — two mission framings on the same ring course.
// One job: Timed Ring Run vs Score Run rules, timer, win/fail.

import { MissionTuning } from '../core/settings.js';

export const MissionKind = {
  TIMED: 'timed',
  SCORE: 'score',
};

export const MissionInfo = {
  timed: {
    id: 'timed',
    title: 'Timed Ring Run',
    blurb: 'Thread all 4 rings before the clock runs out. Each ring adds time.',
  },
  score: {
    id: 'score',
    title: 'Score Run',
    blurb: 'Chase the highest score: rings, low passes, and a clean finish.',
  },
};

export class Mission {
  constructor(kind) {
    this.kind = kind === MissionKind.SCORE ? MissionKind.SCORE : MissionKind.TIMED;
    this.timeLeft = MissionTuning.timedDuration;
    this.elapsed = 0;
    this.finished = false;
    this.failed = false;
    this.failReason = '';
  }

  reset(kind) {
    if (kind) this.kind = kind === MissionKind.SCORE ? MissionKind.SCORE : MissionKind.TIMED;
    this.timeLeft = MissionTuning.timedDuration;
    this.elapsed = 0;
    this.finished = false;
    this.failed = false;
    this.failReason = '';
  }

  update(dt) {
    if (this.finished || this.failed) return;
    this.elapsed += dt;
    if (this.kind === MissionKind.TIMED) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.failed = true;
        this.failReason = 'Out of time — the rings slipped away.';
      }
    } else {
      // Score Run counts up; no hard clock, fuel is the pressure.
      this.timeLeft = this.elapsed;
    }
  }

  onRingPassed() {
    if (this.kind === MissionKind.TIMED) {
      this.timeLeft += MissionTuning.ringTimeBonus;
    }
  }

  complete() {
    this.finished = true;
  }

  fail(reason) {
    this.failed = true;
    this.failReason = reason;
  }

  getTimerLabel() {
    if (this.kind === MissionKind.TIMED) return 'TIME LEFT';
    return 'ELAPSED';
  }

  getTimerSeconds() {
    return this.kind === MissionKind.TIMED ? this.timeLeft : this.elapsed;
  }
}

export function createMission(kind) {
  return new Mission(kind);
}

export function listMissionKinds() {
  return [MissionInfo.timed, MissionInfo.score];
}
