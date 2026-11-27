// main.js — boot entry and shot-mode dispatch for SKYBOUND.
// One job: read the URL, build the Game, and route to menu or a screenshot pose.

import { createGame } from './core/game.js';

export function parseShotMode(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (shot === 'cover' || shot === 'closeup' || shot === 'wide' || shot === 'top') return shot;
  return null;
}

export function bootGame() {
  const canvas = document.getElementById('game-canvas');
  const dom = {
    hudRoot: document.getElementById('hud'),
    menuRoot: document.getElementById('menu'),
    overlayRoot: document.getElementById('overlays'),
  };
  const game = createGame(canvas, dom, {});
  const shot = parseShotMode(window.location.search);
  if (shot) {
    game.applyShotPose(shot);
  } else {
    game.startLoop();
  }
  return game;
}

bootGame();
