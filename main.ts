// Ashfall Sigils — entry program (Node 22, standard library only).
//
// The game itself is the static site under game/ (plain HTML + ES modules,
// no build step, no network). This program hands it in: it copies game/
// and screenshots/ from beside this file into the output directory and
// writes dossier.json with the kit's vendored buildDossier, byte for byte
// the way the grader rebuilds it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: game/ at most 993 entries and 48 MiB, paths at most
// 1000 bytes, at most 4 screenshots of 256 KiB, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(`Ashfall Sigils: game/ + ${shots} screenshots + dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: buildDossier refused this entry:', err.message);
    process.exitCode = 1;
  } else if ((err as NodeJS.ErrnoException)?.code) {
    // Filesystem trouble (read-only output, missing folder): say so plainly
    // instead of dying with a stack the grader would only see as a failure.
    console.error('main.ts: could not write output:', (err as Error).message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
