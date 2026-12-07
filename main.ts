// Nusantara Strikers — main.ts: serahkan game ke /output.
// Menyalin game/ + screenshots/ dari repo ke direktori output lalu menulis
// /output/dossier.json memakai buildDossier dari vendor/makefun-game.ts.
// Dijalankan dengan Node 22+ (type stripping bawaan): `node main.ts`,
// atau `MAKEFUN_OUTPUT_DIR=out node main.ts` di luar grader.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

// Batas dossier kompetisi best-soccer-game (lihat competition.yaml):
// teks maks 160 KiB, maks 4 screenshot @ 256 KiB, game maks 993 entri / 48 MiB.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error('main.ts: ' + message);
  process.exit(1);
}

function copyTree(src: string, dst: string): void {
  if (!existsSync(src)) fail('tidak ada: ' + src);
  if (!statSync(src).isDirectory()) fail('bukan direktori: ' + src);
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true, dereference: true });
}

function main(): void {
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');

  // Output bersih: hapus ISI OUT_DIR saja. Di grader, OUT_DIR (/output)
  // adalah mount point milik root: program tidak boleh menghapus,
  // me-rename, atau me-recreate /output itu sendiri (EACCES -> exit 1).
  // /output selalu mulai kosong, jadi membersihkan isinya sudah cukup.
  mkdirSync(OUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUT_DIR)) {
    rmSync(join(OUT_DIR, entry), { recursive: true, force: true });
  }

  copyTree(gameSrc, join(OUT_DIR, 'game'));
  copyTree(shotsSrc, join(OUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUT_DIR, CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);

  // Mode output eksplisit: grader membaca /output sebagai user lain,
  // jadi semua file harus 0644 dan semua direktori 0755 — jangan andalkan
  // umask ambient (cpSync membawa mode 0444 dari repo read-only, dan
  // writeFileSync mengikuti umask). /output sendiri tidak di-chmod.
  const fixModes = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) {
        fixModes(p);
        chmodSync(p, 0o755);
      } else {
        chmodSync(p, 0o644);
      }
    }
  };
  fixModes(OUT_DIR);

  // Ringkasan kecil untuk log (bukan bagian dossier).
  const parsed = JSON.parse(new TextDecoder().decode(dossier)) as { text?: string };
  const textLen = parsed.text ? Buffer.byteLength(parsed.text, 'utf8') : 0;
  console.log('main.ts: output -> ' + OUT_DIR);
  console.log('main.ts: dossier.json ' + dossier.length + ' bytes, text ' + textLen + ' bytes');
}

main();
