// SKYBOUND: Island Flight — make.fun entry hand-in program (Node 22, stdlib only).
// Copies game/ + screenshots/ beside this file to /output (or MAKEFUN_OUTPUT_DIR)
// and writes dossier.json via the vendored makefun-game library. The game itself is
// plain static files under game/ — no build step, no network request at runtime.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Never remove the output directory itself (the grader mounts it) — clear only
// its known children so re-runs stay deterministic without touching the mount.
mkdirSync(out, { recursive: true });
for (const child of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(out, child), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
