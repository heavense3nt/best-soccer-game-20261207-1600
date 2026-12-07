# Nusantara Strikers — Sepak Bola Kampung 5v5

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/heavense3nt/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/heavense3nt/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Game sepak bola 2D lengkap yang jalan di browser desktop dari file statis,
tanpa koneksi internet. Dibangun untuk kompetisi make.fun
`best-soccer-game-20261207-1600` ("Make the best soccer game").

## Cara main

Buka `game/index.html` di browser desktop (atau jalankan server statis apa pun
di folder `game/`), lalu pilih mode di layar judul:

- **Pertandingan 5v5** — 90 detik, Nusantara (merah) vs Komodo (biru).
- **Adu Penalti** — 5 tendangan bergantian, kamu menendang dan jadi kiper.

| Kontrol | Aksi |
| --- | --- |
| WASD / tombol panah | Gerakkan pemain (otomatis pemain terdekat bola) |
| Tahan lalu lepas Spasi | Tendang / umpan — makin lama ditahan makin keras |
| Shift | Sprint |
| Klik mouse di lapangan | Tendang ke titik yang diklik |
| 1 / 2 / 3 | Kesulitan: Mudah / Normal / Sulit |
| M | Bisu |
| Enter | Mulai / main lagi |

## Isi game

- **Lapangan lengkap**: rumput belang, garis, lingkaran tengah, kotak penalti,
  dua gawang berjaring, tribun penuh penonton, dan papan iklan.
- **Tim 5v5**: kiper, dua bek, gelandang, dan penyerang per tim.
- **AI lawan & kawan**: kiper dengan refleks dan posisi, bek menekan bola,
  rekan membuka ruang, penyerang lawan mengumpan dan menembak.
- **Fisika bola**: gesekan, pantulan tepi lapangan, dribel, umpan, tekel,
  dan tendangan keras/lemah (power bar saat menahan Spasi).
- **Pertandingan yang bisa berakhir**: scoreboard + jam mundur, gol memicu
  confetti, sorakan penonton, dan flash; layar akhir menampilkan pemenang
  plus statistik (gol, tembakan, penguasaan bola) dan tombol main lagi.
- **Adu penalti**: bidik dengan mouse/panah, kiper AI menebak arah; saat
  giliran lawan kamu yang jadi kiper.
- **Suara WebAudio murni**: peluit, bunyi tendangan, sorakan penonton —
  tanpa file audio eksternal.
- **Tiga tingkat kesulitan** yang mengubah kecepatan AI, refleks kiper,
  dan akurasi tembakan lawan.

## Screenshot & playtest

Empat screenshot di `screenshots/` adalah render asli dari kode game
(`?scene=title|kickoff|goal|fulltime`). Game sudah di-playtest headless
sampai tamat (gerak, tendang, gol, fulltime, penalti) — lihat riwayat commit.

## Struktur kode

- `game/index.html` — halaman game (Canvas 2D, tanpa network request).
- `game/src/config.js` — ukuran lapangan, tim, formasi, kesulitan.
- `game/src/audio.js` — suara WebAudio (peluit, tendangan, sorakan).
- `game/src/input.js` — keyboard + mouse.
- `game/src/game.js` — state, fisika bola, AI, alur pertandingan & penalti.
- `game/src/render.js` — gambar lapangan, pemain, bola, HUD, layar-layar.
- `game/src/main.js` — loop game dan scene dari URL.
- `main.ts` — menyalin `game/` + `screenshots/` ke `/output` dan menulis
  `/output/dossier.json` via `buildDossier` dari `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — pustaka dossier dari kit kompetisi (tak diubah).

## Lisensi

MIT — lihat `LICENSE`.
