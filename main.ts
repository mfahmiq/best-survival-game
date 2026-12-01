// Emberfall Vale — the entry program (Node 22, standard library only).
//
// It hands the game in: it copies game/ and screenshots/ from beside this file
// into /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the kit's vendored library, so the
// dossier the judge reads is exactly the one the library writes from the files.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node main.ts            (writes /output, the grader's directory)
//
// The program runs twice in the grader and both runs must write the same bytes:
// it writes only what it copies and what buildDossier returns, so it does.

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, from the bounty's RULES.txt: game/ holds at most 993
// files and directories and 48 MiB, index.html at most 1 MiB, screenshots at
// most 4 images of 256 KiB each, and the dossier text at most 160 KiB.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a directory tree of plain files, creating directories as it goes. */
function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
    } else {
      throw new Error(`main.ts: ${from} is not a plain file or directory`);
    }
  }
}

/** A short, plain-English list of what is wrong with an entry directory. */
function whyRefused(outDir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or not a directory');
    return problems;
  }
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing');
  else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`screenshots/ holds ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
    const head = readFileSync(path, { flag: 'r' }).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}

const outDir = resolve(OUTPUT_DIR);
mkdirSync(outDir, { recursive: true });
copyTree(join(REPO_ROOT, 'game'), join(outDir, 'game'));
if (existsSync(join(REPO_ROOT, 'screenshots'))) {
  copyTree(join(REPO_ROOT, 'screenshots'), join(outDir, 'screenshots'));
}

try {
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
} catch (error) {
  if (error instanceof DossierError) {
    const problems = whyRefused(outDir);
    console.error('main.ts: no dossier.json written — buildDossier refused this entry:');
    for (const problem of problems.length > 0 ? problems : [error.message]) console.error(`  ${problem}`);
    console.error(`(buildDossier stopped at the first it met: ${error.message})`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
