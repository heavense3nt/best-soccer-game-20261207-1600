// Nusantara Strikers — config: ukuran lapangan, tim, kesulitan, aturan.
// Semua angka gameplay terpusat di sini supaya mudah ditelaah.
'use strict';

const NS_CONFIG = {
  W: 1280,
  H: 800,
  // Area lapangan (di bawah scoreboard).
  PITCH: { x: 70, y: 110, w: 1140, h: 620 },
  GOAL_MOUTH: 190, // tinggi mulut gawang (px)
  GOAL_DEPTH: 34,
  BALL_R: 10,
  PLAYER_R: 16,
  MATCH_SECONDS: 90,
  PENALTY_ROUNDS: 5,
  GOAL_CELEBRATE: 2.6, // detik banner gol
  RESULT_PAUSE: 1.4, // detik jeda antar tendangan penalti
  PLAYER_SPEED: 265,
  SPRINT_MULT: 1.5,
  GK_SPEED: 330,
  BALL_FRICTION: 0.40, // per detik, peluruhan eksponensial
  KICK_MIN: 420,
  KICK_MAX: 1080,
  CHARGE_TIME: 0.55, // detik tahan Spasi untuk tendangan keras
  TEAMS: {
    home: { name: 'NUSANTARA', short: 'NSA', color: '#e63946', dark: '#a8232e', trim: '#ffffff' },
    away: { name: 'KOMODO', short: 'KMD', color: '#2a6fdb', dark: '#1c4f9e', trim: '#ffd23f' },
  },
  // Formasi 5v5: [peran, x relatif dari gawang sendiri, y relatif dari tengah]
  FORMATION: [
    ['GK', 46, 0],
    ['DF', 300, -150],
    ['DF', 300, 150],
    ['MF', 470, 0],
    ['FW', 720, 0],
  ],
  // Kesulitan: kecepatan AI lawan, refleks kiper, akurasi tembakan AI.
  DIFFICULTY: [
    { label: 'MUDAH', aiSpeed: 0.82, gkReflex: 0.55, aiError: 90, aiShoot: 0.55 },
    { label: 'NORMAL', aiSpeed: 1.0, gkReflex: 0.75, aiError: 55, aiShoot: 0.75 },
    { label: 'SULIT', aiSpeed: 1.18, gkReflex: 0.92, aiError: 30, aiShoot: 0.92 },
  ],
};

// Warna lapangan & tribun.
const NS_COLORS = {
  grassA: '#3da33d',
  grassB: '#359636',
  line: 'rgba(255,255,255,0.92)',
  stand: '#1d5c2e',
  crowd: ['#ffd23f', '#ffffff', '#ff6b6b', '#4cc9f0', '#f72585', '#80ed99'],
};
