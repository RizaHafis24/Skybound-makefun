// menu.js — main menu: title, mission select, controls list.
// One job: present the two missions and start the chosen sortie.

import { MissionInfo, MissionKind } from '../gameplay/mission.js';

export class MainMenu {
  constructor(root, onStart) {
    this.root = root;
    this.onStart = onStart;
    this.selectedKind = MissionKind.TIMED;
    this.timedBtn = root.querySelector('#mission-timed');
    this.scoreBtn = root.querySelector('#mission-score');
    this.startBtn = root.querySelector('#menu-start');
    this.blurbEl = root.querySelector('#mission-blurb');
    this.bindEvents();
    this.selectMission(MissionKind.TIMED);
  }

  bindEvents() {
    this.timedBtn.addEventListener('click', () => this.selectMission(MissionKind.TIMED));
    this.scoreBtn.addEventListener('click', () => this.selectMission(MissionKind.SCORE));
    this.startBtn.addEventListener('click', () => {
      if (this.onStart) this.onStart(this.selectedKind);
    });
  }

  selectMission(kind) {
    this.selectedKind = kind;
    this.timedBtn.classList.toggle('selected', kind === MissionKind.TIMED);
    this.scoreBtn.classList.toggle('selected', kind === MissionKind.SCORE);
    this.blurbEl.textContent = MissionInfo[kind].blurb;
  }

  show() {
    this.root.classList.add('visible');
  }

  hide() {
    this.root.classList.remove('visible');
  }
}

export function createMainMenu(root, onStart) {
  return new MainMenu(root, onStart);
}

export function getControlsText() {
  return 'W/S pitch · A/D roll + turn · Shift faster · Space slower · Mouse steer · Esc pause · R restart';
}
