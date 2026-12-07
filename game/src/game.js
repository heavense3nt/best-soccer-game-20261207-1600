// Nusantara Strikers — game: state, fisika bola, AI tim, alur pertandingan & penalti.
'use strict';

function nsClamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function nsDist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function nsRand(a, b) { return a + Math.random() * (b - a); }

function nsMakePlayer(team, role, hx, hy, num) {
  return {
    team, role, num,
    x: hx, y: hy, vx: 0, vy: 0,
    homeX: hx, homeY: hy,
    fx: 1, fy: 0, // arah hadap
    speed: NS_CONFIG.PLAYER_SPEED,
    controlled: false, kickCharge: 0, kickCharging: false,
    lunge: 0, // timer tekel
  };
}

function nsFormation(team) {
  const P = NS_CONFIG.PITCH;
  const cy = P.y + P.h / 2;
  const dir = team === 'home' ? 1 : -1; // home menyerang ke kanan
  const baseX = team === 'home' ? P.x : P.x + P.w;
  return NS_CONFIG.FORMATION.map(([role, rx, ry], i) => {
    const x = baseX + dir * rx;
    return nsMakePlayer(team, role, x, cy + ry, i + 1);
  });
}

function nsNewGame(mode, difficulty) {
  const P = NS_CONFIG.PITCH;
  const g = {
    mode, // 'match' | 'penalty'
    difficulty: difficulty || 1,
    phase: 'title', // title | playing | goal | fulltime | penalty | penaltyEnd
    titleSel: 0, // 0 = pertandingan, 1 = penalti
    score: { home: 0, away: 0 },
    clock: NS_CONFIG.MATCH_SECONDS,
    ball: { x: P.x + P.w / 2, y: P.y + P.h / 2, vx: 0, vy: 0, owner: null, lastTouch: null },
    players: [...nsFormation('home'), ...nsFormation('away')],
    stats: { shots: { home: 0, away: 0 }, poss: { home: 0, away: 0 } },
    goalTimer: 0, goalTeam: null,
    confetti: [],
    banner: '',
    message: '',
    // Penalti
    pen: null,
    // Crowd: titik penonton acak (seed tetap per game).
    crowd: [],
    flash: 0,
    time: 0,
  };
  for (let i = 0; i < 420; i++) {
    g.crowd.push({
      x: nsRand(0, NS_CONFIG.W), y: nsRand(0, NS_CONFIG.H),
      c: NS_COLORS.crowd[i % NS_COLORS.crowd.length],
      ph: nsRand(0, Math.PI * 2),
    });
  }
  return g;
}

function nsDiff(g) { return NS_CONFIG.DIFFICULTY[g.difficulty]; }

function nsResetKickoff(g, teamWithBall) {
  const P = NS_CONFIG.PITCH;
  g.players = [...nsFormation('home'), ...nsFormation('away')];
  g.ball.x = P.x + P.w / 2; g.ball.y = P.y + P.h / 2;
  g.ball.vx = 0; g.ball.vy = 0; g.ball.owner = teamWithBall || 'home';
  // Penendang kickoff berdiri di samping bola.
  const fw = g.players.find((p) => p.team === (teamWithBall || 'home') && p.role === 'FW');
  if (fw) { fw.x = g.ball.x - (fw.team === 'home' ? 26 : -26); fw.y = g.ball.y + 6; }
  g.goalTimer = 0; g.goalTeam = null; g.banner = '';
}

function nsStartMatch(g) {
  g.mode = 'match';
  g.phase = 'playing';
  g.score = { home: 0, away: 0 };
  g.clock = NS_CONFIG.MATCH_SECONDS;
  g.stats = { shots: { home: 0, away: 0 }, poss: { home: 0, away: 0 } };
  g.confetti = [];
  nsResetKickoff(g, 'home');
}

function nsStartPenalty(g) {
  g.mode = 'penalty';
  g.phase = 'penalty';
  g.score = { home: 0, away: 0 };
  g.stats = { shots: { home: 0, away: 0 }, poss: { home: 0, away: 0 } };
  g.confetti = [];
  g.pen = {
    round: 1, turn: 'home', // penendang saat ini
    kicks: [], // {team, result: 'goal'|'save'|'miss'}
    aim: { x: 0, y: 0 }, // target tendangan pemain
    state: 'aim', // aim | flying | done
    timer: 0,
    shooter: null, gk: null,
    scored: false,
  };
  nsSetupPenaltyKick(g);
}

function nsPenaltySpot(g, team) {
  const P = NS_CONFIG.PITCH;
  const cy = P.y + P.h / 2;
  return team === 'home'
    ? { x: P.x + P.w - 170, y: cy }
    : { x: P.x + 170, y: cy };
}

function nsSetupPenaltyKick(g) {
  const P = NS_CONFIG.PITCH;
  const cy = P.y + P.h / 2;
  const pen = g.pen;
  const shootTeam = pen.turn;
  const gkTeam = shootTeam === 'home' ? 'away' : 'home';
  const spot = nsPenaltySpot(g, shootTeam);
  const goalX = shootTeam === 'home' ? P.x + P.w : P.x;
  // Hanya penendang + kiper di lapangan saat penalti.
  const shooter = nsMakePlayer(shootTeam, 'FW', spot.x, spot.y, 9);
  const gk = nsMakePlayer(gkTeam, 'GK', goalX + (shootTeam === 'home' ? -46 : 46), cy, 1);
  g.players = [shooter, gk];
  pen.shooter = shooter; pen.gk = gk;
  g.ball.x = spot.x; g.ball.y = spot.y; g.ball.vx = 0; g.ball.vy = 0;
  g.ball.owner = shootTeam; g.ball.lastTouch = shootTeam;
  pen.aim = { x: goalX, y: cy + (shootTeam === 'home' ? -40 : 40) };
  pen.state = 'aim'; pen.timer = 0; pen.scored = false;
  g.message = shootTeam === 'home'
    ? 'GILIRANMU! Arahkan dengan mouse / panah, lalu SPASI untuk menendang'
    : 'GILIRAN KOMODO — gerakkan kipermu dengan panah, tahan bola!';
}

function nsFinishPenaltyKick(g, result) {
  const pen = g.pen;
  pen.kicks.push({ team: pen.turn, result });
  if (result === 'goal') g.score[pen.turn]++;
  pen.state = 'done'; pen.timer = NS_CONFIG.RESULT_PAUSE;
  g.banner = result === 'goal' ? 'GOOOL!' : result === 'save' ? 'DITANGKAP KIPER!' : 'MELESET!';
  if (result === 'goal') {
    nsSpawnConfetti(g, g.ball.x, g.ball.y);
    g.flash = 0.25;
  }
}

function nsNextPenaltyTurn(g) {
  const pen = g.pen;
  if (pen.turn === 'home') { pen.turn = 'away'; nsSetupPenaltyKick(g); return; }
  pen.turn = 'home'; pen.round++;
  if (pen.round > NS_CONFIG.PENALTY_ROUNDS) {
    g.phase = 'penaltyEnd';
    g.banner = '';
    return;
  }
  nsSetupPenaltyKick(g);
}

function nsSpawnConfetti(g, x, y) {
  const colors = ['#ffd23f', '#e63946', '#2a6fdb', '#80ed99', '#f72585', '#ffffff'];
  for (let i = 0; i < 140; i++) {
    g.confetti.push({
      x, y,
      vx: nsRand(-260, 260), vy: nsRand(-420, -60),
      c: colors[i % colors.length], s: nsRand(4, 9), life: nsRand(1.2, 2.2),
    });
  }
}

function nsKickBall(g, player, tx, ty, power) {
  const b = g.ball;
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const speed = NS_CONFIG.KICK_MIN + power * (NS_CONFIG.KICK_MAX - NS_CONFIG.KICK_MIN);
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.owner = null;
  b.lastTouch = player.team;
  // Hitung tembakan: tendangan dari separuh lapangan sendiri ke arah gawang lawan.
  const P = NS_CONFIG.PITCH;
  const attacking = player.team === 'home' ? b.x > P.x + P.w / 2 : b.x < P.x + P.w / 2;
  const towardGoal = player.team === 'home' ? b.vx > 0 : b.vx < 0;
  if (attacking && towardGoal) g.stats.shots[player.team]++;
}

// --- AI -----------------------------------------------------------------

function nsNearestToBall(players, team) {
  let best = null, bd = 1e9;
  for (const p of players) {
    if (team && p.team !== team) continue;
    const d = nsDist(p.x, p.y, NS_CONFIG.__ballX || 0, NS_CONFIG.__ballY || 0);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function nsMoveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.fx = dx / d; p.fy = dy / d;
}

function nsUpdateAI(g, dt, input) {
  const P = NS_CONFIG.PITCH;
  const cy = P.y + P.h / 2;
  const b = g.ball;
  const diff = nsDiff(g);
  const homeHas = b.owner === 'home';
  const awayHas = b.owner === 'away';

  for (const p of g.players) {
    if (p.controlled) continue;
    const isHome = p.team === 'home';
    const attackDir = isHome ? 1 : -1;
    const myGoalX = isHome ? P.x : P.x + P.w;
    const oppGoalX = isHome ? P.x + P.w : P.x;
    const speed = p.speed * (p.team === 'away' ? diff.aiSpeed : 1);

    if (p.role === 'GK') {
      // Kiper: jaga garis gawang, ikuti posisi bola, tepis bila bola mendekat.
      const gx = myGoalX + (isHome ? 34 : -34);
      const ty = nsClamp(b.y, cy - NS_CONFIG.GOAL_MOUTH / 2 + 24, cy + NS_CONFIG.GOAL_MOUTH / 2 - 24);
      const ballComing = (isHome ? b.vx < -260 : b.vx > 260) && nsDist(b.x, b.y, gx, ty) < 400;
      if (ballComing && Math.random() < diff.gkReflex) {
        nsMoveToward(p, b.x, b.y, NS_CONFIG.GK_SPEED * 1.6, dt);
      } else {
        const shift = nsClamp((b.x - (P.x + P.w / 2)) / (P.w / 2), -1, 1) * 26;
        nsMoveToward(p, gx + shift * attackDir * 0.4, ty, NS_CONFIG.GK_SPEED * 0.8, dt);
      }
      continue;
    }

    const hasBall = b.owner === p.team;
    const oppHasBall = b.owner && b.owner !== p.team;
    const loose = !b.owner;

    if (hasBall) {
      // Pembawa bola AI: dribel ke gawang, umpan bila ditekan, tembak bila dekat.
      const carrier = g.players.find((q) => q.team === p.team && nsDist(q.x, q.y, b.x, b.y) < 30);
      if (carrier === p) {
        const distGoal = nsDist(b.x, b.y, oppGoalX, cy);
        const pressed = g.players.some((q) => q.team !== p.team && nsDist(q.x, q.y, b.x, b.y) < 70);
        if (distGoal < 280 && Math.random() < diff.aiShoot * dt * 1.6) {
          nsKickBall(g, p, oppGoalX, cy + nsRand(-diff.aiError, diff.aiError), 0.85);
        } else if (pressed && Math.random() < dt * 2.2) {
          // Umpan ke rekan paling bebas.
          let mate = null, bestScore = -1;
          for (const q of g.players) {
            if (q.team !== p.team || q === p) continue;
            const space = Math.min(...g.players.filter((o) => o.team !== p.team).map((o) => nsDist(q.x, q.y, o.x, o.y)));
            const fwd = (q.x - p.x) * attackDir;
            const sc = space + fwd * 0.4;
            if (sc > bestScore) { bestScore = sc; mate = q; }
          }
          if (mate) nsKickBall(g, p, mate.x, mate.y, 0.35);
        } else {
          nsMoveToward(p, oppGoalX, cy + nsRand(-40, 40) * 0.2, speed, dt);
        }
      } else {
        // Rekan tanpa bola: buka ruang ke depan.
        nsMoveToward(p, p.homeX + attackDir * 120, p.homeY, speed * 0.7, dt);
      }
    } else if (oppHasBall || loose) {
      // Bertahan / rebut: yang terdekat menekan bola, sisanya jaga posisi.
      const mates = g.players.filter((q) => q.team === p.team && q.role !== 'GK');
      let closest = mates[0], bd = 1e9;
      for (const q of mates) { const d = nsDist(q.x, q.y, b.x, b.y); if (d < bd) { bd = d; closest = q; } }
      if (closest === p) {
        nsMoveToward(p, b.x, b.y, speed * 1.08, dt);
      } else {
        const shiftX = nsClamp((b.x - (P.x + P.w / 2)) / (P.w / 2), -1, 1) * 90;
        nsMoveToward(p, p.homeX + shiftX * attackDir, p.homeY, speed * 0.8, dt);
      }
    }
  }
}

// --- Update utama ---------------------------------------------------------

function nsUpdate(g, dt, input, sound) {
  g.time += dt;
  const P = NS_CONFIG.PITCH;
  const cy = P.y + P.h / 2;
  const b = g.ball;

  // Confetti selalu jatuh.
  for (const c of g.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 520 * dt; c.life -= dt;
  }
  g.confetti = g.confetti.filter((c) => c.life > 0 && c.y < NS_CONFIG.H + 20);
  if (g.flash > 0) g.flash -= dt;

  if (g.phase === 'title') {
    // Animasi latar: bola menggelinding pelan di tengah.
    b.x += 26 * dt; if (b.x > P.x + P.w - 60) b.x = P.x + 60;
    return;
  }

  if (g.phase === 'goal') {
    g.goalTimer -= dt;
    nsStepBall(g, dt);
    if (g.goalTimer <= 0) {
      g.phase = 'playing';
      nsResetKickoff(g, g.goalTeam === 'home' ? 'away' : 'home');
    }
    return;
  }

  if (g.phase === 'fulltime' || g.phase === 'penaltyEnd') return;

  if (g.phase === 'penalty') {
    nsUpdatePenalty(g, dt, input, sound);
    return;
  }

  if (g.phase !== 'playing') return;

  // Jam mundur hanya saat bola hidup.
  g.clock -= dt;
  if (g.clock <= 0) {
    g.clock = 0;
    g.phase = 'fulltime';
    g.banner = '';
    sound.whistle(3);
    return;
  }

  // Pemain yang dikontrol: yang terdekat dari bola di tim home.
  let ctrl = null, bd = 1e9;
  for (const p of g.players) {
    p.controlled = false;
    if (p.team !== 'home' || p.role === 'GK') continue;
    const d = nsDist(p.x, p.y, b.x, b.y);
    if (d < bd) { bd = d; ctrl = p; }
  }
  if (ctrl) ctrl.controlled = true;

  // Kontrol pemain (keyboard + klik mouse untuk menendang ke titik).
  if (ctrl) {
    const ax = input.axis();
    const sp = ctrl.speed * (input.sprint() ? NS_CONFIG.SPRINT_MULT : 1);
    ctrl.vx = ax.x * sp; ctrl.vy = ax.y * sp;
    if (ax.x || ax.y) { ctrl.fx = ax.x; ctrl.fy = ax.y; }
    const nearBall = nsDist(ctrl.x, ctrl.y, b.x, b.y) < 40;
    if (nearBall && input.kickHeld()) {
      ctrl.kickCharging = true;
      ctrl.kickCharge = Math.min(NS_CONFIG.CHARGE_TIME, ctrl.kickCharge + dt);
    } else if (ctrl.kickCharging && !input.kickHeld()) {
      // Lepas Spasi: tendang.
      const power = 0.25 + (ctrl.kickCharge / NS_CONFIG.CHARGE_TIME) * 0.75;
      nsPlayerKick(g, ctrl, power, input, sound);
      ctrl.kickCharging = false; ctrl.kickCharge = 0;
    } else if (input.mouse.clicked && nearBall) {
      nsPlayerKick(g, ctrl, 0.55, input, sound, { x: input.mouse.x, y: input.mouse.y });
    }
    if (input.kickHit() && !nearBall) {
      // Tekel: lunge ke arah bola.
      ctrl.lunge = 0.22;
      const d = Math.max(1, nsDist(ctrl.x, ctrl.y, b.x, b.y));
      ctrl.vx = ((b.x - ctrl.x) / d) * ctrl.speed * 2.1;
      ctrl.vy = ((b.y - ctrl.y) / d) * ctrl.speed * 2.1;
    }
    if (ctrl.lunge > 0) ctrl.lunge -= dt;
  }

  NS_CONFIG.__ballX = b.x; NS_CONFIG.__ballY = b.y;
  nsUpdateAI(g, dt, input);

  // Gerakkan semua pemain, jaga di dalam lapangan.
  for (const p of g.players) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = nsClamp(p.x, P.x + 14, P.x + P.w - 14);
    p.y = nsClamp(p.y, P.y + 14, P.y + P.h - 14);
    if (!p.controlled) { p.vx *= 0.86; p.vy *= 0.86; }
  }

  nsStepBall(g, dt);
  nsCheckGoal(g, sound);
}

function nsPlayerKick(g, player, power, input, sound, target) {
  const b = g.ball;
  let tx, ty;
  if (target) { tx = target.x; ty = target.y; }
  else {
    // Cari rekan searah hadap untuk umpan pendek; kalau tidak ada, tembak ke gawang.
    const P = NS_CONFIG.PITCH;
    const cy = P.y + P.h / 2;
    const goalX = P.x + P.w;
    let mate = null, best = 1e9;
    for (const q of g.players) {
      if (q.team !== 'home' || q === player) continue;
      const dx = q.x - player.x, dy = q.y - player.y;
      const dot = dx * player.fx + dy * player.fy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (dot > 40 && d < 420 && d < best) { best = d; mate = q; }
    }
    if (mate && power < 0.6) { tx = mate.x; ty = mate.y; }
    else { tx = goalX; ty = cy + player.fy * 60; }
  }
  nsKickBall(g, player, tx, ty, power);
  sound.kick(power);
  player.kickCharge = 0;
}

function nsStepBall(g, dt) {
  const P = NS_CONFIG.PITCH;
  const b = g.ball;
  const cy = P.y + P.h / 2;
  const mouthTop = cy - NS_CONFIG.GOAL_MOUTH / 2;
  const mouthBottom = cy + NS_CONFIG.GOAL_MOUTH / 2;

  // Bola yang dikuasai: menempel di depan pembawa.
  if (b.owner) {
    const carrier = g.players.find((p) => p.team === b.owner && nsDist(p.x, p.y, b.x, b.y) < 40);
    if (carrier) {
      const ox = carrier.fx * 20, oy = carrier.fy * 20;
      b.x = carrier.x + ox; b.y = carrier.y + oy;
      b.vx = carrier.vx; b.vy = carrier.vy;
      // Lawan yang menyentuh bola bisa merebut.
      for (const o of g.players) {
        if (o.team !== b.owner && nsDist(o.x, o.y, b.x, b.y) < 20 && Math.random() < dt * 0.45) {
          b.owner = o.team;
          b.vx = o.vx * 0.6; b.vy = o.vy * 0.6;
        }
      }
    } else {
      b.owner = null;
    }
  }

  if (!b.owner) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    const fr = Math.exp(-NS_CONFIG.BALL_FRICTION * dt);
    b.vx *= fr; b.vy *= fr;
    if (Math.abs(b.vx) < 6) b.vx = 0;
    if (Math.abs(b.vy) < 6) b.vy = 0;
    // Pantul tepi atas/bawah.
    if (b.y < P.y + NS_CONFIG.BALL_R) { b.y = P.y + NS_CONFIG.BALL_R; b.vy = Math.abs(b.vy) * 0.72; }
    if (b.y > P.y + P.h - NS_CONFIG.BALL_R) { b.y = P.y + P.h - NS_CONFIG.BALL_R; b.vy = -Math.abs(b.vy) * 0.72; }
    // Pantul kiri/kanan, kecuali mulut gawang.
    const inMouth = b.y > mouthTop && b.y < mouthBottom;
    if (b.x < P.x + NS_CONFIG.BALL_R && !inMouth) { b.x = P.x + NS_CONFIG.BALL_R; b.vx = Math.abs(b.vx) * 0.72; }
    if (b.x > P.x + P.w - NS_CONFIG.BALL_R && !inMouth) { b.x = P.x + P.w - NS_CONFIG.BALL_R; b.vx = -Math.abs(b.vx) * 0.72; }
    // Bola di dalam gawang: tahan di dalam jaring, jangan lolos ke tribun.
    if (inMouth) {
      if (b.x < P.x - NS_CONFIG.GOAL_DEPTH) { b.x = P.x - NS_CONFIG.GOAL_DEPTH; b.vx = Math.abs(b.vx) * 0.3; }
      if (b.x > P.x + P.w + NS_CONFIG.GOAL_DEPTH) { b.x = P.x + P.w + NS_CONFIG.GOAL_DEPTH; b.vx = -Math.abs(b.vx) * 0.3; }
    }
    // Bola lepas yang disentuh pemain langsung dikuasai.
    for (const p of g.players) {
      if (nsDist(p.x, p.y, b.x, b.y) < 26 && Math.hypot(b.vx, b.vy) < 430) {
        b.owner = p.team; b.lastTouch = p.team;
        b.vx = p.vx; b.vy = p.vy;
        break;
      }
    }
  }

  // Penguasaan bola untuk statistik.
  if (b.owner) g.stats.poss[b.owner] += dt;

  // Bola keluar jauh melewati garis gawang di luar mulut = tendangan gawang (reset ke tengah).
  if (b.x < P.x - NS_CONFIG.GOAL_DEPTH - 30 || b.x > P.x + P.w + NS_CONFIG.GOAL_DEPTH + 30) {
    nsResetKickoff(g, b.lastTouch === 'home' ? 'away' : 'home');
  }
}

function nsCheckGoal(g, sound) {
  const P = NS_CONFIG.PITCH;
  const b = g.ball;
  const cy = P.y + P.h / 2;
  const inMouth = b.y > cy - NS_CONFIG.GOAL_MOUTH / 2 && b.y < cy + NS_CONFIG.GOAL_MOUTH / 2;
  if (!inMouth || b.owner) return;
  if (b.x < P.x - 2) {
    g.score.away++;
    nsOnGoal(g, 'away', sound);
  } else if (b.x > P.x + P.w + 2) {
    g.score.home++;
    nsOnGoal(g, 'home', sound);
  }
}

function nsOnGoal(g, team, sound) {
  g.phase = 'goal';
  g.goalTeam = team;
  g.goalTimer = NS_CONFIG.GOAL_CELEBRATE;
  g.banner = team === 'home' ? 'GOOOL! NUSANTARA!' : 'GOL KOMODO...';
  nsSpawnConfetti(g, g.ball.x, g.ball.y);
  g.flash = 0.3;
  sound.cheer();
  sound.goalHorn();
}

// --- Penalti ---------------------------------------------------------------

function nsUpdatePenalty(g, dt, input, sound) {
  const pen = g.pen;
  const P = NS_CONFIG.PITCH;
  const cy = P.y + P.h / 2;
  const b = g.ball;
  const diff = nsDiff(g);

  if (pen.state === 'done') {
    pen.timer -= dt;
    nsStepBall(g, dt);
    if (pen.timer <= 0) { g.banner = ''; nsNextPenaltyTurn(g); }
    return;
  }

  if (pen.state === 'aim') {
    if (pen.turn === 'home') {
      // Pemain menendang: arahkan target dengan panah/mouse.
      const goalX = P.x + P.w;
      const ax = input.axis();
      pen.aim.x = nsClamp(pen.aim.x + ax.x * 320 * dt, goalX - 10, goalX + 26);
      pen.aim.y = nsClamp(pen.aim.y + ax.y * 320 * dt, cy - NS_CONFIG.GOAL_MOUTH / 2 + 12, cy + NS_CONFIG.GOAL_MOUTH / 2 - 12);
      if (input.mouse.down) {
        pen.aim.x = nsClamp(input.mouse.x, goalX - 10, goalX + 26);
        pen.aim.y = nsClamp(input.mouse.y, cy - NS_CONFIG.GOAL_MOUTH / 2 + 12, cy + NS_CONFIG.GOAL_MOUTH / 2 - 12);
      }
      // Kiper AI bersiap di garis.
      const gk = pen.gk;
      gk.x = P.x + P.w - 34;
      gk.y += (nsClamp(b.y, cy - 70, cy + 70) - gk.y) * Math.min(1, dt * 3);
      if (input.kickHit()) {
        // Tendang ke target, dengan sedikit error.
        const err = nsRand(-34, 34) * (1.4 - diff.gkReflex * 0.6);
        nsKickBall(g, pen.shooter, pen.aim.x, pen.aim.y + err, 0.95);
        sound.kick(0.9);
        // Kiper AI menebak arah (refleks kesulitan).
        const diveY = Math.random() < diff.gkReflex
          ? pen.aim.y + nsRand(-46, 46)
          : cy + nsRand(-90, 90);
        gk.vy = nsClamp((diveY - gk.y) * 6, -520, 520);
        pen.state = 'flying';
      }
    } else {
      // AI menendang, pemain jadi kiper.
      const gk = pen.gk;
      gk.controlled = true;
      const ax = input.axis();
      gk.vy = ax.y * NS_CONFIG.GK_SPEED * 1.25;
      gk.y = nsClamp(gk.y + gk.vy * dt, cy - NS_CONFIG.GOAL_MOUTH / 2 + 10, cy + NS_CONFIG.GOAL_MOUTH / 2 - 10);
      gk.x = P.x + 34;
      // AI menendang setelah jeda singkat.
      pen.timer += dt;
      if (pen.timer > 0.9) {
        const targetY = cy + (Math.random() < 0.5 ? -1 : 1) * nsRand(40, 82);
        nsKickBall(g, pen.shooter, P.x, targetY, 0.95);
        sound.kick(0.9);
        pen.state = 'flying';
      }
    }
    return;
  }

  // state 'flying': bola meluncur ke gawang.
  if (pen.state === 'flying') {
    const gk = pen.gk;
    // Saat AI menendang, pemain masih bisa menggerakkan kipernya.
    if (pen.turn === 'away') {
      const ax = input.axis();
      gk.vy = ax.y * NS_CONFIG.GK_SPEED * 1.25;
    }
    gk.y += gk.vy * dt;
    gk.y = nsClamp(gk.y, cy - NS_CONFIG.GOAL_MOUTH / 2 - 30, cy + NS_CONFIG.GOAL_MOUTH / 2 + 30);
    gk.vy *= 0.94;
    b.x += b.vx * dt; b.y += b.vy * dt;
    const fr = Math.exp(-NS_CONFIG.BALL_FRICTION * dt);
    b.vx *= fr; b.vy *= fr;
    // Kiper menyentuh bola = penyelamatan.
    if (nsDist(gk.x, gk.y, b.x, b.y) < 30) {
      b.vx = (pen.turn === 'home' ? -1 : 1) * 120; b.vy = nsRand(-160, 160);
      b.owner = null;
      sound.groan();
      nsFinishPenaltyKick(g, 'save');
      return;
    }
    const goalX = pen.turn === 'home' ? P.x + P.w : P.x;
    const passed = pen.turn === 'home' ? b.x >= goalX + 4 : b.x <= goalX - 4;
    if (passed) {
      const inMouth = b.y > cy - NS_CONFIG.GOAL_MOUTH / 2 && b.y < cy + NS_CONFIG.GOAL_MOUTH / 2;
      if (inMouth) {
        sound.cheer();
        nsFinishPenaltyKick(g, 'goal');
      } else {
        sound.groan();
        nsFinishPenaltyKick(g, 'miss');
      }
      return;
    }
    // Bola berhenti sebelum gawang (tak mungkin, pengaman).
    if (Math.hypot(b.vx, b.vy) < 40) { nsFinishPenaltyKick(g, 'miss'); }
  }
}
