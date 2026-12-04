// Petal & Pollen entry point (Node 22, standard library only).
// The game itself is the static site under game/ — plain HTML, CSS and ES
// modules a browser loads offline with no network requests. This program
// hands the entry in: it copies game/ and screenshots/ beside this file into
// the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json there with the vendored make.fun library.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Check the dossier locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 160 KiB of dossier text, at most 4 screenshots
// of 256 KiB each, and the game tree limits the platform enforces.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every problem we can find
  // locally so one run shows the whole repair list.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const problem of listProblems(out, caps)) console.error(`  ${problem}`);
  process.exitCode = 1;
}

function listProblems(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  let files = 0;
  let bytes = 0;
  const walk = (at: string, rel: string) => {
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
        problems.push(`game/${path}: path over ${caps.game_path_max_bytes} bytes`);
      }
      if (entry.isDirectory()) walk(join(at, entry.name), path);
      else if (entry.isFile()) {
        files += 1;
        bytes += lstatSync(join(at, entry.name)).size;
      } else {
        problems.push(`game/${path}: not a plain file`);
      }
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  if (files > (caps.game_max_files ?? Infinity)) problems.push(`game/ has ${files} files (max ${caps.game_max_files})`);
  if (bytes > (caps.game_max_bytes ?? Infinity)) problems.push(`game/ files total ${bytes} bytes (max ${caps.game_max_bytes})`);
  const shotsDir = join(dir, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort()
    : [];
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > (caps.screenshots?.max ?? 4)) problems.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots?.max})`);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > (caps.screenshots?.max_bytes ?? 262144)) problems.push(`screenshots/${name} is ${size} bytes (max ${caps.screenshots?.max_bytes})`);
    const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
    if (!isJpeg && !isPng) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
  }
  return problems;
}
