// input.js — keyboard + mouse input state for SKYBOUND.
// One job: track pilot inputs and expose them as normalized axes each frame.

export class InputState {
  constructor() {
    this.pitchAxis = 0;   // -1 (nose down) .. +1 (nose up)
    this.rollAxis = 0;    // -1 (bank left) .. +1 (bank right)
    this.throttleUp = false;
    this.throttleDown = false;
    this.pausePressed = false;
    this.restartPressed = false;
    this.anyKeyPressed = false;
    this.mouseSteerX = 0; // -1 .. +1 from pointer position
    this.mouseSteerY = 0;
    this.mouseActive = false;
    this.keysDown = new Set();
    this.pointerDown = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.dragSteerX = 0;
    this.dragSteerY = 0;
  }
}

export function createInputState() {
  return new InputState();
}

export function attachInputListeners(state, canvas) {
  const onKeyDown = (event) => {
    const code = event.code;
    state.keysDown.add(code);
    state.anyKeyPressed = true;
    if (code === 'Escape') state.pausePressed = true;
    if (code === 'KeyR') state.restartPressed = true;
    if (code === 'Space') event.preventDefault();
    updateKeyboardAxes(state);
  };
  const onKeyUp = (event) => {
    state.keysDown.delete(event.code);
    updateKeyboardAxes(state);
  };
  const onPointerMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    state.mouseSteerX = clampAxis(nx);
    state.mouseSteerY = clampAxis(ny);
    state.mouseActive = true;
    if (state.pointerDown) {
      const dx = (event.clientX - state.lastPointerX) / 220;
      const dy = (event.clientY - state.lastPointerY) / 220;
      state.dragSteerX = clampAxis(state.dragSteerX + dx);
      state.dragSteerY = clampAxis(state.dragSteerY + dy);
      state.lastPointerX = event.clientX;
      state.lastPointerY = event.clientY;
    }
  };
  const onPointerDown = (event) => {
    state.pointerDown = true;
    state.lastPointerX = event.clientX;
    state.lastPointerY = event.clientY;
    state.anyKeyPressed = true;
  };
  const onPointerUp = () => {
    state.pointerDown = false;
    state.dragSteerX *= 0.4;
    state.dragSteerY *= 0.4;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  return { onKeyDown, onKeyUp, onPointerMove, onPointerDown, onPointerUp };
}

function clampAxis(v) {
  return Math.max(-1, Math.min(1, v));
}

export function updateKeyboardAxes(state) {
  const k = state.keysDown;
  let pitch = 0;
  let roll = 0;
  // W = pitch down, S = pitch up (per master prompt).
  if (k.has('KeyW') || k.has('ArrowUp')) pitch -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) pitch += 1;
  if (k.has('KeyA') || k.has('ArrowLeft')) roll -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) roll += 1;
  state.pitchAxis = pitch;
  state.rollAxis = roll;
  state.throttleUp = k.has('ShiftLeft') || k.has('ShiftRight');
  state.throttleDown = k.has('Space');
}

export function readCombinedAxes(state) {
  let pitch = state.pitchAxis;
  let roll = state.rollAxis;
  if (state.mouseActive && pitch === 0 && roll === 0) {
    // Gentle mouse steer only when keyboard is idle, so keys always win.
    pitch = -state.mouseSteerY * 0.7;
    roll = state.mouseSteerX * 0.7;
  }
  if (state.pointerDown) {
    pitch = clampAxis(pitch + state.dragSteerY * 0.6);
    roll = clampAxis(roll + state.dragSteerX * 0.6);
  }
  return { pitch: clampAxis(pitch), roll: clampAxis(roll) };
}

export function consumePausePress(state) {
  const v = state.pausePressed;
  state.pausePressed = false;
  return v;
}

export function consumeRestartPress(state) {
  const v = state.restartPressed;
  state.restartPressed = false;
  return v;
}

export function decayDragSteer(state, dt) {
  const decay = Math.exp(-2.2 * dt);
  state.dragSteerX *= decay;
  state.dragSteerY *= decay;
}
