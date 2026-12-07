// main.ts — the hand-in. It copies this repository's game/ and screenshots/ into /output
// (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader), then writes /output/dossier.json
// with buildDossier from the kit's own vendored library, which is the one thing the judge reads.
// It also prints what it measured, so a local run tells you the numbers before you submit:
// `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
//
// Serve the game locally with `node serve.ts` and open http://127.0.0.1:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The scorer's own caps. Only text_max_bytes shapes the dossier's text; the rest refuse an entry
 * the scorer would refuse anyway: more than four screenshots or one over 256 KiB, more than 993
 * files or 48 MiB under game/, or a path under game/ longer than 1000 bytes.
 */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface Found {
  path: string;
  bytes: number;
}

/** Every plain file under `dir`, with its size and its POSIX path relative to `dir`. */
function walk(dir: string, base: string = dir): Found[] {
  if (!existsSync(dir)) return [];
  const files: Found[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full, base));
    else if (entry.isFile()) files.push({ path: relative(base, full).split(sep).join('/'), bytes: statSync(full).size });
  }
  return files;
}

/** The extensions buildDossier shows as source text rather than listing as assets. */
const SOURCE_EXT = /\.(html|js|mjs|css|glsl|vert|frag|wgsl|json)$/i;

const isSource = (path: string): boolean =>
  SOURCE_EXT.test(path) && !path.startsWith('vendor/') && !/\.min\.(js|mjs|css)$/i.test(path);

const total = (files: Found[]): number => files.reduce((sum, file) => sum + file.bytes, 0);
const kb = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KiB`;

/** What this run measured: the numbers the gate's caps are about. */
function report(gameFiles: Found[], shots: Found[], dossierBytes: number): void {
  const sources = gameFiles.filter((file) => isSource(file.path));
  const textBytes = total(sources);
  const lines = [
    `main.ts: wrote ${join(output, 'dossier.json')} (${kb(dossierBytes)} bytes)`,
    `  game/        ${gameFiles.length} files, ${kb(total(gameFiles))} (caps: ${CAPS.game_max_files} files, 48 MiB)`,
    `  source text ${sources.length} files, ${textBytes} bytes of ${CAPS.text_max_bytes} (${Math.round(
      (textBytes / CAPS.text_max_bytes) * 100,
    )}% of the dossier's text cap)`,
    `  screenshots  ${shots.length} image(s): ${shots.map((shot) => `${shot.path} (${kb(shot.bytes)})`).join(', ') || 'none yet'}`,
    '  largest sources:',
    ...sources
      .slice()
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 6)
      .map((file) => `    ${file.bytes.toString().padStart(6)} bytes  ${file.path}`),
  ];
  if (textBytes >= CAPS.text_max_bytes) lines.push('  WARNING: the source text reaches the cap and will be cut in the dossier.');
  if (shots.length === 0) lines.push('  WARNING: screenshots/ is empty; the cover is the first image by name.');
  console.log(lines.join('\n'));
}

mkdirSync(output, { recursive: true });
cpSync(join(here, 'game'), join(output, 'game'), { recursive: true });
mkdirSync(join(output, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(output, 'screenshots'), { recursive: true });

const gameFiles = walk(join(output, 'game'));
const shots = walk(join(output, 'screenshots'));

try {
  const dossier = buildDossier(output, CAPS);
  writeFileSync(join(output, 'dossier.json'), dossier);
  report(gameFiles, shots, dossier.byteLength);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at its first refusal; name it, say where the entry stands, and fail the run
  // so a bad hand-in is loud rather than silent.
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  console.error(`  game/        ${gameFiles.length} files, ${kb(total(gameFiles))}`);
  console.error(`  source text ${total(gameFiles.filter((file) => isSource(file.path)))} bytes of ${CAPS.text_max_bytes}`);
  console.error(`  screenshots  ${shots.length} image(s)`);
  process.exitCode = 1;
}
