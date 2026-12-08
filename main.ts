// Pocket Pitch Clash — entry program for make.fun's "Make the best soccer game".
//
// The game itself lives in game/ as one self-contained page (game/index.html):
// a Canvas 2D 5-a-side soccer match that runs offline in a desktop browser.
// This program's only job is to hand the game in: it mirrors game/ and
// screenshots/ into the output directory and asks the vendored make.fun
// library to summarise the result as dossier.json for the judge.
//
// Run it the way the grader does (Node 22, no dependencies to install):
//   node main.ts                      -> writes to /output
//   MAKEFUN_OUTPUT_DIR=out node main.ts   -> writes to ./out (local trial)

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as lib from './vendor/makefun-game.ts';

const entryDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy one of the entry's folders into the output, replacing what was there.
function mirror(folderName: string): void {
  const from = path.join(entryDir, folderName);
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, path.join(outputDir, folderName), { recursive: true });
}

fs.mkdirSync(outputDir, { recursive: true });
mirror('game');
mirror('screenshots');

// A quick preflight, so a broken entry fails loudly here instead of at the gate:
// the game folder must hold its page, and at least one screenshot must have come across.
const gamePage = path.join(outputDir, 'game', 'index.html');
if (!fs.existsSync(gamePage)) {
  console.error('Pocket Pitch Clash cannot be handed in: game/index.html is missing from the entry.');
  process.exit(1);
}
const shotsDir = path.join(outputDir, 'screenshots');
const shotNames = fs.existsSync(shotsDir)
  ? fs.readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shotNames.length === 0) {
  console.error('Pocket Pitch Clash cannot be handed in: screenshots/ is empty, the judge needs pictures of the game.');
  process.exit(1);
}
console.log(`Handing in ${shotNames.length} screenshot(s): ${shotNames.join(', ')}`);

// The gate's limits for this competition, in the shape buildDossier expects.
const gateCaps: lib.DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

try {
  const dossier = lib.buildDossier(outputDir, gateCaps);
  fs.writeFileSync(path.join(outputDir, 'dossier.json'), dossier);
  console.log(`Pocket Pitch Clash handed in: dossier.json (${dossier.length} bytes) written to ${outputDir}`);
} catch (err) {
  if (err instanceof lib.DossierError) {
    console.error(`Pocket Pitch Clash cannot be handed in: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
