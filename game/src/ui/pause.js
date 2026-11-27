// pause.js — pause, crash, and mission-complete overlays.
// One job: make every stop state read clearly (criterion 3).

export class Overlays {
  constructor(root, handlers) {
    this.root = root;
    this.handlers = handlers;
    this.pauseEl = root.querySelector('#overlay-pause');
    this.crashEl = root.querySelector('#overlay-crash');
    this.completeEl = root.querySelector('#overlay-complete');
    this.crashReasonEl = root.querySelector('#crash-reason');
    this.completeTextEl = root.querySelector('#complete-text');
    this.bindButtons();
  }

  bindButtons() {
    const wire = (selector, fn) => {
      const el = this.root.querySelector(selector);
      if (el && fn) el.addEventListener('click', fn);
    };
    wire('#pause-resume', () => this.handlers.onResume && this.handlers.onResume());
    wire('#pause-restart', () => this.handlers.onRestart && this.handlers.onRestart());
    wire('#pause-menu', () => this.handlers.onMenu && this.handlers.onMenu());
    wire('#crash-restart', () => this.handlers.onRestart && this.handlers.onRestart());
    wire('#crash-menu', () => this.handlers.onMenu && this.handlers.onMenu());
    wire('#complete-restart', () => this.handlers.onRestart && this.handlers.onRestart());
    wire('#complete-menu', () => this.handlers.onMenu && this.handlers.onMenu());
  }

  showPause() {
    this.hideAll();
    this.pauseEl.classList.add('visible');
  }

  showCrash(reason) {
    this.hideAll();
    this.crashReasonEl.textContent = reason;
    this.crashEl.classList.add('visible');
  }

  showComplete(text) {
    this.hideAll();
    this.completeTextEl.textContent = text;
    this.completeEl.classList.add('visible');
  }

  hideAll() {
    this.pauseEl.classList.remove('visible');
    this.crashEl.classList.remove('visible');
    this.completeEl.classList.remove('visible');
  }
}

export function createOverlays(root, handlers) {
  return new Overlays(root, handlers);
}

export function crashReasonForKind(kind) {
  if (kind === 'water') return 'Ditched in the ocean — hull lost. Press R to fly again.';
  if (kind === 'terrain') return 'Struck terrain — hull lost. Press R to fly again.';
  if (kind === 'fuel') return 'Fuel exhausted — forced landing. Press R to fly again.';
  return 'Flight ended. Press R to fly again.';
}
