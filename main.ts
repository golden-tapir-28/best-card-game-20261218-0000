// THORNBOUND hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus ES modules,
// no network, no assets). This program copies game/ and screenshots/ into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json there with the vendored make.fun library, exactly the
// bytes the gate rebuilds and compares. It never deletes the output tree and
// is deterministic: two runs over the same repository write identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Data files resolve from MAKEFUN_BOT_DIR when the grader sets it, else from
// this file's own directory, else from the working directory.
function botDir(): string {
  const fromEnv = process.env.MAKEFUN_BOT_DIR;
  if (fromEnv && existsSync(join(fromEnv, 'game', 'index.html'))) return fromEnv;
  const besideMain = fileURLToPath(new URL('.', import.meta.url));
  if (existsSync(join(besideMain, 'game', 'index.html'))) return besideMain;
  return process.cwd();
}

const source = botDir();
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly before copying if a screenshot breaks the gate's shape rules
// (3-4 PNG/JPEG files, each at most 256 KiB, long side at most 1280 and
// short side at least 480), so a bad render is caught locally, not graded.
function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  if (!existsSync(dir)) return ['screenshots/ is missing'];
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) problems.push(`screenshots/ holds ${names.length} files, want 3 or 4`);
  for (const name of names) {
    const path = join(dir, name);
    const bytes = statSync(path).size;
    if (bytes > 262144) problems.push(`${name} is ${bytes} bytes, over the 256 KiB cap`);
    const head = readFileSync(path).subarray(0, 24);
    const isPng = head.length >= 24 && head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    if (isPng) {
      const width = head.readUInt32BE(16);
      const height = head.readUInt32BE(20);
      if (Math.max(width, height) > 1280) problems.push(`${name} is ${width}x${height}, long side over 1280`);
      if (Math.min(width, height) < 480) problems.push(`${name} is ${width}x${height}, short side under 480`);
    } else if (!(head[0] === 0xff && head[1] === 0xd8)) {
      problems.push(`${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

const shotProblems = checkScreenshots(join(source, 'screenshots'));
if (shotProblems.length > 0) {
  for (const problem of shotProblems) console.error(`thornbound: ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(source, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(source, 'screenshots'))) {
  cpSync(join(source, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the gate would refuse (screenshot count/size, game tree
// size and path length).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`thornbound: dossier.json written (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`thornbound: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
