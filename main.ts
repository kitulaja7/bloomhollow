// BLOOMHOLLOW — the make.fun hand-in program (Node 22, stdlib only).
// Written for the best-gardening-game-20261201-2200 bounty: it copies this
// repository's game/ and screenshots/ into /output and writes the dossier
// the judge reads, using the kit's vendored library unchanged.
// Run it exactly as the grader does (outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It must write the same bytes on every run: no clock, no randomness here.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps, from the kit's reference gate: only text_max_bytes
// shapes the dossier's bytes; the rest refuse an entry the scorer would
// refuse (more than 4 screenshots or one over 256 KiB; more than 993 files
// in game/ or 48 MiB of game files in all; a path under game/ over 1000
// bytes — game/ counts beside /output's own 1000-entry cap, its screenshots/
// and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. The grader keeps a run's output
  // from you, so a local run (above) is where you read this before submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exit(1);
}

function refusalReport(
  outDir: string,
  gameDir: string,
  caps: DossierCaps,
  err: DossierError,
): string {
  const lines = ['BLOOMHOLLOW dossier refused:'];
  lines.push(`- ${err.message} (limit: ${err.limit ?? 'input'})`);
  lines.push(`caps: text ${caps.text_max_bytes} bytes, ${caps.screenshots.max} screenshots of ${caps.screenshots.max_bytes} bytes, game ${caps.game_max_files} files / ${caps.game_max_bytes} bytes`);
  return lines.join('\n');
}
