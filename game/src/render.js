// Nusantara Strikers — render: gambar lapangan, pemain, bola, HUD, layar-layar.
'use strict';

function nsFmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function nsDrawPitch(ctx, g) {
  const P = NS_CONFIG.PITCH;
  const W = NS_CONFIG.W, H = NS_CONFIG.H;
  const cy = P.y + P.h / 2;

  // Tribun + penonton.
  ctx.fillStyle = NS_COLORS.stand;
  ctx.fillRect(0, 0, W, H);
  for (const c of g.crowd) {
    const bob = Math.sin(g.time * 2 + c.ph) * 1.5;
    ctx.fillStyle = c.c;
    ctx.fillRect(c.x, c.y + bob, 4, 4);
  }
  // Papan iklan.
  ctx.fillStyle = '#123f22';
  ctx.fillRect(0, P.y - 26, W, 22);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NUSANTARA STRIKERS  •  STADION GARUDA  •  LIGA KAMPUNG 2026', W / 2, P.y - 10);

  // Rumput belang.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? NS_COLORS.grassA : NS_COLORS.grassB;
    ctx.fillRect(P.x + (P.w / stripes) * i, P.y, P.w / stripes + 1, P.h);
  }

  // Garis lapangan.
  ctx.strokeStyle = NS_COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  ctx.beginPath();
  ctx.moveTo(P.x + P.w / 2, P.y); ctx.lineTo(P.x + P.w / 2, P.y + P.h);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(P.x + P.w / 2, cy, 82, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(P.x + P.w / 2, cy, 5, 0, Math.PI * 2); ctx.fill();
  // Kotak penalti + kotak gawang.
  for (const s of [1, -1]) {
    const bx = s === 1 ? P.x : P.x + P.w;
    ctx.strokeRect(Math.min(bx, bx + s * 150), cy - 190, 150, 380);
    ctx.strokeRect(Math.min(bx, bx + s * 62), cy - 110, 62, 220);
    ctx.beginPath(); ctx.arc(bx + s * 108, cy, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Titik penalti.
  ctx.beginPath(); ctx.arc(P.x + 170, cy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(P.x + P.w - 170, cy, 4, 0, Math.PI * 2); ctx.fill();

  // Gawang (jaring).
  for (const s of [1, -1]) {
    const gx = s === 1 ? P.x : P.x + P.w;
    const gy = cy - NS_CONFIG.GOAL_MOUTH / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx - s * NS_CONFIG.GOAL_DEPTH), gy, NS_CONFIG.GOAL_DEPTH, NS_CONFIG.GOAL_MOUTH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(gx, gx - s * NS_CONFIG.GOAL_DEPTH), gy, NS_CONFIG.GOAL_DEPTH, NS_CONFIG.GOAL_MOUTH);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx - s * NS_CONFIG.GOAL_DEPTH * (i / 4), gy);
      ctx.lineTo(gx - s * NS_CONFIG.GOAL_DEPTH * (i / 4), gy + NS_CONFIG.GOAL_MOUTH);
      ctx.stroke();
    }
  }
}

function nsDrawPlayer(ctx, p, g) {
  const T = NS_CONFIG.TEAMS[p.team];
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Badan (lingkaran jersey) + kepala.
  ctx.fillStyle = T.color;
  ctx.beginPath(); ctx.arc(p.x, p.y, NS_CONFIG.PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = T.trim;
  ctx.stroke();
  ctx.fillStyle = '#f5d0a9';
  ctx.beginPath(); ctx.arc(p.x, p.y - 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(p.x, p.y - 9, 7, Math.PI, 0); ctx.fill();
  // Nomor punggung.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.num), p.x, p.y + 12);
  // Arah hadap.
  ctx.strokeStyle = T.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.fx * 20, p.y + p.fy * 20);
  ctx.stroke();
  // Ring pemain yang dikontrol.
  if (p.controlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, NS_CONFIG.PLAYER_R + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - NS_CONFIG.PLAYER_R - 16);
    ctx.lineTo(p.x - 7, p.y - NS_CONFIG.PLAYER_R - 26);
    ctx.lineTo(p.x + 7, p.y - NS_CONFIG.PLAYER_R - 26);
    ctx.closePath(); ctx.fill();
  }
  // Bar tenaga tendangan.
  if (p.kickCharging) {
    const w = 44, h = 7;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y - NS_CONFIG.PLAYER_R - 34, w, h);
    ctx.fillStyle = p.kickCharge > NS_CONFIG.CHARGE_TIME * 0.66 ? '#ff4757' : '#ffd23f';
    ctx.fillRect(p.x - w / 2, p.y - NS_CONFIG.PLAYER_R - 34, w * (p.kickCharge / NS_CONFIG.CHARGE_TIME), h);
  }
}

function nsDrawBall(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 9, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y, NS_CONFIG.BALL_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x - 6, b.y - 4, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 6, b.y - 4, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x, b.y + 6, 1.8, 0, Math.PI * 2); ctx.fill();
}

function nsDrawHUD(ctx, g) {
  const W = NS_CONFIG.W;
  const T = NS_CONFIG.TEAMS;
  // Bar skor.
  ctx.fillStyle = 'rgba(10,20,14,0.92)';
  ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 84, W, 4);
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = T.home.color;
  ctx.fillText(T.home.name, 300, 40);
  ctx.fillStyle = T.away.color;
  ctx.fillText(T.away.name, W - 300, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(g.score.home + '  -  ' + g.score.away, W / 2, 48);
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = '#ffd23f';
  const clockTxt = g.mode === 'penalty'
    ? 'PENALTI • RONDE ' + (g.pen ? g.pen.round : 1) + '/' + NS_CONFIG.PENALTY_ROUNDS
    : 'BABAK • ' + nsFmtClock(g.clock);
  ctx.fillText(clockTxt, W / 2, 74);
  // Kesulitan.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9be29b';
  ctx.fillText('LEVEL: ' + NS_CONFIG.DIFFICULTY[g.difficulty].label, 24, 40);
  ctx.fillText(g.mode === 'penalty' ? 'ADU PENALTI' : 'PERTANDINGAN 5v5', 24, 62);
  // Tendangan penalti yang sudah terjadi.
  if (g.mode === 'penalty' && g.pen) {
    ctx.textAlign = 'right';
    let x = W - 24;
    ctx.font = 'bold 22px sans-serif';
    for (let i = g.pen.kicks.length - 1; i >= 0; i--) {
      const k = g.pen.kicks[i];
      ctx.fillStyle = k.result === 'goal' ? '#80ed99' : '#ff6b6b';
      ctx.fillText(k.result === 'goal' ? '●' : '✕', x, 48);
      x -= 26;
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('TENDANGAN', W - 24, 70);
  }
  // Pesan konteks (mis. instruksi penalti).
  if (g.message && (g.phase === 'penalty' || g.phase === 'playing')) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const mw = ctx.measureText(g.message).width + 28;
    ctx.fillRect(W / 2 - mw / 2, NS_CONFIG.H - 46, mw, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(g.message, W / 2, NS_CONFIG.H - 25);
  }
}

function nsDrawConfetti(ctx, g) {
  for (const c of g.confetti) {
    ctx.fillStyle = c.c;
    ctx.fillRect(c.x, c.y, c.s, c.s * 0.6);
  }
}

function nsButton(ctx, x, y, w, h, label, active, hover) {
  ctx.fillStyle = active ? '#ffd23f' : hover ? '#e63946' : '#123f22';
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = active ? '#111' : '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  return { x, y, w, h };
}

function nsDrawTitle(ctx, g, input) {
  const W = NS_CONFIG.W, H = NS_CONFIG.H;
  ctx.fillStyle = 'rgba(6,26,12,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('★  SEPAK BOLA KAMPUNG  ★', W / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText('NUSANTARA', W / 2, 230);
  ctx.fillStyle = '#e63946';
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText('STRIKERS', W / 2, 320);
  ctx.fillStyle = '#c8f5c8';
  ctx.font = '20px sans-serif';
  ctx.fillText('5 lawan 5 di lapangan kampung — rebut bola, umpan, dan bobol gawang lawan!', W / 2, 360);

  const mx = input.mouse.x, my = input.mouse.y;
  const b1 = nsButton(ctx, W / 2 - 260, 410, 520, 62, '⚽  PERTANDINGAN 5v5  (90 DETIK)', g.titleSel === 0, mx > W / 2 - 260 && mx < W / 2 + 260 && my > 410 && my < 472);
  const b2 = nsButton(ctx, W / 2 - 260, 486, 520, 62, '🥅  ADU PENALTI  (5 TENDANGAN)', g.titleSel === 1, mx > W / 2 - 260 && mx < W / 2 + 260 && my > 486 && my < 548);
  g._titleButtons = [b1, b2];

  // Pilih kesulitan.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('KESULITAN', W / 2, 596);
  g._diffButtons = [];
  NS_CONFIG.DIFFICULTY.forEach((d, i) => {
    const bx = W / 2 - 240 + i * 170;
    g._diffButtons.push(nsButton(ctx, bx, 612, 150, 48, d.label, g.difficulty === i, mx > bx && mx < bx + 150 && my > 612 && my < 660));
  });

  ctx.fillStyle = '#9be29b';
  ctx.font = '17px sans-serif';
  ctx.fillText('GERAK: WASD / Panah   •   TENDANG / UMPAN: tahan lalu lepas SPASI   •   SPRINT: Shift', W / 2, 700);
  ctx.fillText('Klik mouse di lapangan = tendang ke titik itu   •   Enter = mulai', W / 2, 726);
}

function nsDrawGoalBanner(ctx, g) {
  const W = NS_CONFIG.W;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 300, W, 130);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(g.banner, W / 2, 372);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(NS_CONFIG.TEAMS.home.name + ' ' + g.score.home + '  -  ' + g.score.away + ' ' + NS_CONFIG.TEAMS.away.name, W / 2, 410);
}

function nsDrawFulltime(ctx, g, input) {
  const W = NS_CONFIG.W, H = NS_CONFIG.H;
  ctx.fillStyle = 'rgba(6,26,12,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const winner = g.score.home > g.score.away ? 'home' : g.score.home < g.score.away ? 'away' : null;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(g.mode === 'penalty' ? 'ADU PENALTI SELESAI!' : 'FULL TIME!', W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(NS_CONFIG.TEAMS.home.name + '  ' + g.score.home + ' - ' + g.score.away + '  ' + NS_CONFIG.TEAMS.away.name, W / 2, 220);
  ctx.fillStyle = winner ? NS_CONFIG.TEAMS[winner].color : '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(
    winner ? '🏆  ' + NS_CONFIG.TEAMS[winner].name + ' MENANG!' : '🤝  SERI! SAMA KUAT!',
    W / 2, 268);
  // Statistik.
  const possTotal = Math.max(1, g.stats.poss.home + g.stats.poss.away);
  const rows = [
    ['Gol', g.score.home, g.score.away],
    ['Tembakan', g.stats.shots.home, g.stats.shots.away],
    ['Penguasaan bola', Math.round((g.stats.poss.home / possTotal) * 100) + '%', Math.round((g.stats.poss.away / possTotal) * 100) + '%'],
  ];
  ctx.font = 'bold 22px sans-serif';
  let y = 340;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('STATISTIK AKHIR', W / 2, y);
  y += 44;
  for (const [label, hv, av] of rows) {
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff';
    ctx.fillText(String(hv), W / 2 - 130, y);
    ctx.textAlign = 'center'; ctx.fillStyle = '#9be29b';
    ctx.fillText(label, W / 2, y);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
    ctx.fillText(String(av), W / 2 + 130, y);
    y += 40;
  }
  if (g.mode === 'penalty' && g.pen) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c8f5c8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Rincian tendangan: ' + g.pen.kicks.map((k) => (k.team === 'home' ? 'NSA' : 'KMD') + ':' + (k.result === 'goal' ? 'GOL' : k.result === 'save' ? 'SAVE' : 'MISS')).join('  •  '), W / 2, y + 8);
  }
  const mx = input.mouse.x, my = input.mouse.y;
  g._againButton = nsButton(ctx, W / 2 - 200, 560, 400, 60, '↻  MAIN LAGI', false, mx > W / 2 - 200 && mx < W / 2 + 200 && my > 560 && my < 620);
  ctx.fillStyle = '#9be29b';
  ctx.font = '17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tekan Enter atau klik MAIN LAGI untuk kembali ke layar judul', W / 2, 660);
}

function nsDrawPenaltyAim(ctx, g) {
  const pen = g.pen;
  if (!pen || pen.state !== 'aim' || pen.turn !== 'home') return;
  // Target bidikan.
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(pen.aim.x, pen.aim.y, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pen.aim.x - 22, pen.aim.y); ctx.lineTo(pen.aim.x + 22, pen.aim.y);
  ctx.moveTo(pen.aim.x, pen.aim.y - 22); ctx.lineTo(pen.aim.x, pen.aim.y + 22);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BIDIKAN', pen.aim.x, pen.aim.y - 30);
}

function nsRender(ctx, g, input) {
  const W = NS_CONFIG.W, H = NS_CONFIG.H;
  ctx.clearRect(0, 0, W, H);
  nsDrawPitch(ctx, g);
  for (const p of g.players) nsDrawPlayer(ctx, p, g);
  nsDrawBall(ctx, g.ball);
  nsDrawPenaltyAim(ctx, g);
  nsDrawConfetti(ctx, g);
  nsDrawHUD(ctx, g);
  if (g.phase === 'title') nsDrawTitle(ctx, g, input);
  if (g.phase === 'goal' && g.banner) nsDrawGoalBanner(ctx, g);
  if (g.phase === 'penalty' && g.banner) nsDrawGoalBanner(ctx, g);
  if (g.phase === 'fulltime' || g.phase === 'penaltyEnd') nsDrawFulltime(ctx, g, input);
  // Flash putih saat gol.
  if (g.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, g.flash * 2) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}
