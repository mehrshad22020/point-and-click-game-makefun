// The Lantern Keeper — make.fun dossier entrypoint.
//
// Run it from the repo root:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It copies game/ and screenshots/ into the output directory and writes
// out/dossier.json with the vendored dossier builder
// (vendor/makefun-game.ts, copied unchanged from the make.fun kit).
// The scorer runs that same builder on what is handed in and requires
// the dossier to match byte for byte, so this program is deliberately
// thin: copy, build, write, report.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier written: ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
