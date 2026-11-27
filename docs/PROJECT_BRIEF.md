# SKYBOUND: Island Flight — Project Brief

A 3D arcade flight game over a bright tropical archipelago, built as static
files under `game/` (raw ES modules + vendored Three.js, no build step).

## The sortie

Auto-forward flight in a low-poly prop plane. Thread four cyan checkpoint
rings in order — over the main island, across open ocean, past the atolls,
and toward the volcano — while managing speed, fuel, and hull.

- **Timed Ring Run:** finish all rings before the clock; each ring adds time.
- **Score Run:** maximize score with rings, runway low-passes, and a clean finish.
- Fuel drains with throttle; rings and runway low-passes refill it.
- Terrain or water impact ends the flight; grazing terrain damages the hull.

## Controls

W pitch down, S pitch up, A/D roll and turn, Shift faster, Space slower,
mouse steer, Esc pause, R restart.

## Tech notes

- Three.js vendored separately as `game/vendor/three.module.min.js`.
- Trees and clouds instanced/merged for a low draw-call budget; no shadow maps.
- All audio synthesized with WebAudio; no audio files, no network requests.
- `src-tauri/` config is present for post-bounty desktop packaging; not built here.
