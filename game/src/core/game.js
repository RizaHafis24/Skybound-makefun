// game.js — Game class: renderer, loop, and state machine.
// One job: wire every system together (menu / flying / paused / crashed / complete).

import * as THREE from 'three';
import { createInputState, attachInputListeners, readCombinedAxes, consumePausePress, consumeRestartPress, decayDragSteer } from './input.js';
import { createAircraft } from '../aircraft/aircraft.js';
import { checkGroundCollision, isOverRunwayLowPass } from '../aircraft/flightPhysics.js';
import { createChaseCamera } from '../camera/chaseCamera.js';
import { createOceanGroup, animateOcean } from '../world/ocean.js';
import { buildIslandsGroup } from '../world/island.js';
import { buildCloudsGroup, animateClouds } from '../world/clouds.js';
import { setupSceneAtmosphere, buildEnvironmentGroup, animateVolcanoSmoke } from '../world/environment.js';
import { createCheckpointCourse } from '../gameplay/checkpoint.js';
import { createMission, MissionKind } from '../gameplay/mission.js';
import { createScoringSystem } from '../gameplay/scoring.js';
import { createSynthAudio } from '../audio/synthAudio.js';
import { createHud } from '../ui/hud.js';
import { createMainMenu } from '../ui/menu.js';
import { createOverlays, crashReasonForKind } from '../ui/pause.js';

export const GameState = {
  MENU: 'menu',
  FLYING: 'flying',
  PAUSED: 'paused',
  CRASHED: 'crashed',
  COMPLETE: 'complete',
  SHOT: 'shot',
};

export class Game {
  constructor(canvas, dom, options) {
    this.canvas = canvas;
    this.options = options || {};
    this.state = GameState.MENU;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.warnBeepTimer = 0;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.scene = new THREE.Scene();
    setupSceneAtmosphere(this.scene);
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 900);

    // World.
    const oceanBuilt = createOceanGroup();
    this.ocean = oceanBuilt.ocean;
    this.scene.add(oceanBuilt.group);
    this.scene.add(buildIslandsGroup(12345));
    const cloudsBuilt = buildCloudsGroup(777);
    this.clouds = cloudsBuilt;
    this.scene.add(cloudsBuilt.group);
    const envBuilt = buildEnvironmentGroup();
    this.smokeGroup = envBuilt.smokeGroup;
    this.scene.add(envBuilt.group);

    // Aircraft + camera + course.
    this.aircraft = createAircraft();
    this.scene.add(this.aircraft.group);
    this.chaseCamera = createChaseCamera(this.camera);
    this.course = createCheckpointCourse();
    this.scene.add(this.course.group);

    // Systems.
    this.input = createInputState();
    attachInputListeners(this.input, canvas);
    this.scoring = createScoringSystem();
    this.mission = createMission(MissionKind.TIMED);
    this.audio = createSynthAudio();
    this.hud = createHud(dom.hudRoot);
    this.menu = createMainMenu(dom.menuRoot, (kind) => this.startSortie(kind));
    this.overlays = createOverlays(dom.overlayRoot, {
      onResume: () => this.resume(),
      onRestart: () => this.startSortie(this.mission.kind),
      onMenu: () => this.toMenu(),
    });

    window.addEventListener('resize', () => this.handleResize());
    this.toMenu();
  }

  handleResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  toMenu() {
    this.state = GameState.MENU;
    this.aircraft.reset();
    this.course.reset();
    this.scoring.reset();
    this.mission.reset(this.mission.kind);
    this.chaseCamera.reset(this.aircraft.flight);
    this.menu.show();
    this.hud.hide();
    this.overlays.hideAll();
    this.audio.updateEngine(0, false);
  }

  startSortie(kind) {
    this.audio.ensureStarted();
    this.audio.playClick();
    this.aircraft.reset();
    this.course.reset();
    this.scoring.reset();
    this.mission.reset(kind);
    this.chaseCamera.reset(this.aircraft.flight);
    this.state = GameState.FLYING;
    this.menu.hide();
    this.overlays.hideAll();
    this.hud.show();
  }

  resume() {
    if (this.state !== GameState.PAUSED) return;
    this.audio.playClick();
    this.state = GameState.FLYING;
    this.overlays.hideAll();
    this.clock.getDelta();
  }

  pause() {
    if (this.state !== GameState.FLYING) return;
    this.audio.playClick();
    this.state = GameState.PAUSED;
    this.overlays.showPause();
    this.audio.updateEngine(0, false);
  }

  crash(kind) {
    this.aircraft.markCrashed();
    this.scoring.applyCrashDamage(kind);
    this.audio.playThud();
    this.audio.updateEngine(0, false);
    this.state = GameState.CRASHED;
    this.overlays.showCrash(crashReasonForKind(kind));
  }

  completeMission() {
    this.mission.complete();
    const timeLeft = this.mission.kind === MissionKind.TIMED ? this.mission.timeLeft : 0;
    this.scoring.onFinish(timeLeft);
    this.audio.playRingChime();
    this.state = GameState.COMPLETE;
    const label = this.mission.kind === MissionKind.TIMED ? 'Timed Ring Run clear!' : 'Score Run clear!';
    this.overlays.showComplete(label + ' Final score ' + this.scoring.score + '. Press R to fly again.');
  }

  failMission(reason) {
    this.mission.fail(reason);
    this.state = GameState.CRASHED;
    this.overlays.showCrash(reason + ' Press R to fly again.');
    this.audio.updateEngine(0, false);
  }

  updateFlying(dt) {
    const axes = readCombinedAxes(this.input);
    decayDragSteer(this.input, dt);
    this.aircraft.update(axes, this.input.throttleUp, this.input.throttleDown, dt);
    const flight = this.aircraft.flight;
    const overRunway = isOverRunwayLowPass(flight);
    this.scoring.update(dt, flight.throttle, overRunway);
    this.mission.update(dt);
    // Ring pass.
    const passed = this.course.checkPass(flight);
    if (passed >= 0) {
      this.scoring.onRingPassed(passed);
      this.mission.onRingPassed();
      this.audio.playRingChime();
      if (this.course.isComplete()) {
        this.completeMission();
        return;
      }
    }
    // Ground interaction: scrape damages, solid hit crashes.
    const ground = checkGroundCollision(flight);
    if (ground.hit) {
      this.crash(ground.kind);
      return;
    }
    if (ground.kind === 'scrape') this.scoring.applyScrapeDamage();
    if (this.scoring.isHullDestroyed()) {
      this.crash('terrain');
      return;
    }
    if (this.scoring.isFuelEmpty()) {
      // Out of fuel: glide down and end the sortie.
      flight.speed = Math.max(8, flight.speed - 6 * dt);
      flight.pitch = Math.max(-0.3, flight.pitch - 0.4 * dt);
      if (flight.position.y <= 1.2) {
        this.crash('fuel');
        return;
      }
    }
    if (this.mission.failed) {
      this.failMission(this.mission.failReason);
      return;
    }
    // Low-fuel warning beep every 2 seconds.
    if (this.scoring.isLowFuel()) {
      this.warnBeepTimer -= dt;
      if (this.warnBeepTimer <= 0) {
        this.audio.playWarningBeep();
        this.warnBeepTimer = 2;
      }
    }
    this.chaseCamera.update(flight, dt);
    this.audio.updateEngine(flight.speed, true);
    this.hud.update(flight, this.scoring, this.mission, this.course);
  }

  updateAmbient(dt) {
    this.elapsed += dt;
    animateOcean(this.ocean, this.elapsed);
    animateClouds(this.clouds, this.elapsed);
    animateVolcanoSmoke(this.smokeGroup, this.elapsed);
    this.course.update(this.elapsed);
  }

  tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    // Pause/restart edges are consumed first so overlays always win the frame.
    if (consumePausePress(this.input)) {
      if (this.state === GameState.FLYING) this.pause();
      else if (this.state === GameState.PAUSED) this.resume();
    }
    if (consumeRestartPress(this.input)) {
      if (this.state === GameState.CRASHED || this.state === GameState.COMPLETE || this.state === GameState.PAUSED) {
        this.startSortie(this.mission.kind);
      }
    }
    if (this.state === GameState.FLYING) this.updateFlying(dt);
    else if (this.state === GameState.MENU) {
      // Gentle menu orbit so the title sits over a living world.
      const t = this.elapsed * 0.08;
      this.camera.position.set(Math.sin(t) * 26, 20, -30 + Math.cos(t) * 14);
      this.camera.lookAt(0, 10, -90);
      this.camera.fov = 55;
      this.camera.updateProjectionMatrix();
    }
    if (this.state !== GameState.PAUSED) this.updateAmbient(dt);
    this.renderer.render(this.scene, this.camera);
  }

  startLoop() {
    const loop = () => {
      this.tick();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Shot mode: deterministic poses per design.md section 6, no input needed.
  applyShotPose(shot) {
    this.state = GameState.SHOT;
    this.menu.hide();
    this.overlays.hideAll();
    this.hud.show();
    this.course.reset();
    this.scoring.reset();
    this.mission.reset(MissionKind.TIMED);
    // Plausible mid-flight instrument values for stills.
    this.scoring.score = 2000;
    this.scoring.fuel = 72;
    this.scoring.hull = 100;
    this.mission.timeLeft = 64;
    this.course.rings[0].passed = false;
    if (shot === 'cover') {
      this.aircraft.setPose({ x: 0, y: 13, z: -38 }, 0, 0.03, -0.06);
      this.aircraft.flight.speed = 26;
      this.chaseCamera.snapToPreset({ x: 4, y: 17, z: -24 }, { x: -8, y: 13, z: -105 }, 44);
    } else if (shot === 'closeup') {
      this.aircraft.setPose({ x: 0, y: 14, z: 30 }, 0.5, 0, 0);
      this.aircraft.flight.speed = 24;
      this.chaseCamera.snapToPreset({ x: 9, y: 18, z: 18 }, { x: 0, y: 14, z: 30 }, 32);
    } else if (shot === 'wide') {
      this.aircraft.setPose({ x: 10, y: 20, z: -45 }, 0.2, 0, 0.15);
      this.aircraft.flight.speed = 28;
      this.chaseCamera.snapToPreset({ x: 90, y: 55, z: 80 }, { x: -25, y: 2, z: -130 }, 68);
    } else if (shot === 'top') {
      this.aircraft.setPose({ x: 0, y: 15, z: -40 }, 0, 0, 0);
      this.aircraft.flight.speed = 24;
      this.chaseCamera.snapToPreset({ x: 0, y: 180, z: -60 }, { x: -15, y: 0, z: -110 }, 58);
    } else {
      this.aircraft.setPose({ x: 0, y: 13, z: -38 }, 0, 0.03, -0.06);
      this.chaseCamera.snapToPreset({ x: 4, y: 17, z: -24 }, { x: -8, y: 13, z: -105 }, 44);
    }
    this.hud.update(this.aircraft.flight, this.scoring, this.mission, this.course);
    this.updateAmbient(0.016);
    this.renderer.render(this.scene, this.camera);
    // Keep rendering so Playwright captures a settled frame.
    const renderShot = () => {
      this.updateAmbient(0.016);
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(renderShot);
    };
    requestAnimationFrame(renderShot);
  }
}

export function createGame(canvas, dom, options) {
  return new Game(canvas, dom, options);
}
