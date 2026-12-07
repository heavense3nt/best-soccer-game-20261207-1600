// Nusantara Strikers — main: loop game, layar judul/akhir, scene dari URL (?scene=).
'use strict';

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = new NSInput(canvas);
  const sound = new NSSound();

  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') || 'title';

  let g = nsNewGame('match', 1);
  g.phase = 'title';

  // Scene awal dari URL — dipakai screenshot & playtest. Semua state berasal
  // dari kode game asli, bukan gambar palsu.
  function applyScene() {
    if (scene === 'kickoff') {
      nsStartMatch(g);
    } else if (scene === 'goal') {
      nsStartMatch(g);
      g.score.home = 1;
      g.clock = 61.5;
      g.phase = 'goal';
      g.goalTeam = 'home';
      g.goalTimer = 2.2;
      g.banner = 'GOOOL! NUSANTARA!';
      g.ball.x = NS_CONFIG.PITCH.x + NS_CONFIG.PITCH.w + 20;
      g.ball.y = NS_CONFIG.PITCH.y + NS_CONFIG.PITCH.h / 2;
      g.ball.owner = null;
      nsSpawnConfetti(g, g.ball.x, g.ball.y);
      g.stats.shots.home = 3;
      g.stats.poss.home = 24; g.stats.poss.away = 18;
    } else if (scene === 'fulltime') {
      nsStartMatch(g);
      g.score.home = 2; g.score.away = 1;
      g.clock = 0;
      g.stats.shots.home = 8; g.stats.shots.away = 5;
      g.stats.poss.home = 52; g.stats.poss.away = 38;
      g.phase = 'fulltime';
    } else if (scene === 'penalty') {
      nsStartPenalty(g);
    }
  }
  applyScene();

  function inBox(b, x, y) { return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  function handleClicks() {
    if (!input.mouse.clicked) return;
    const x = input.mouse.x, y = input.mouse.y;
    sound.ensure();
    if (g.phase === 'title') {
      if (g._titleButtons) {
        if (inBox(g._titleButtons[0], x, y)) { g.titleSel = 0; startSelected(); return; }
        if (inBox(g._titleButtons[1], x, y)) { g.titleSel = 1; startSelected(); return; }
      }
      if (g._diffButtons) {
        g._diffButtons.forEach((b, i) => { if (inBox(b, x, y)) { g.difficulty = i; sound.click(); } });
      }
    } else if (g.phase === 'fulltime' || g.phase === 'penaltyEnd') {
      if (inBox(g._againButton, x, y)) {
        g = nsNewGame('match', g.difficulty);
        g.phase = 'title';
        sound.click();
      }
    }
  }

  function startSelected() {
    sound.ensure();
    sound.whistle(1);
    if (g.titleSel === 0) nsStartMatch(g);
    else nsStartPenalty(g);
  }

  // Keyboard di layar judul / akhir.
  function handleKeys() {
    if (g.phase === 'title') {
      if (input.hit('ArrowUp', 'w')) { g.titleSel = 0; sound.click(); }
      if (input.hit('ArrowDown', 's')) { g.titleSel = 1; sound.click(); }
      if (input.hit('1')) { g.difficulty = 0; sound.click(); }
      if (input.hit('2')) { g.difficulty = 1; sound.click(); }
      if (input.hit('3')) { g.difficulty = 2; sound.click(); }
      if (input.hit('Enter', ' ')) startSelected();
    } else if (g.phase === 'fulltime' || g.phase === 'penaltyEnd') {
      if (input.hit('Enter', ' ')) {
        g = nsNewGame('match', g.difficulty);
        g.phase = 'title';
        sound.click();
      }
    }
    // M = bisu.
    if (input.hit('m')) { sound.muted = !sound.muted; }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleKeys();
    handleClicks();
    nsUpdate(g, dt, input, sound);
    nsRender(ctx, g, input);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Handle untuk playtest headless: baca state & paksa aksi dari luar.
  window.__NS = {
    get game() { return g; },
    state() {
      return {
        phase: g.phase, mode: g.mode,
        score: { ...g.score },
        clock: Math.round(g.clock * 10) / 10,
        ball: { x: Math.round(g.ball.x), y: Math.round(g.ball.y), owner: g.ball.owner },
        players: g.players.length,
        shots: { ...g.stats.shots },
        pen: g.pen ? { round: g.pen.round, turn: g.pen.turn, state: g.pen.state, kicks: g.pen.kicks.slice() } : null,
      };
    },
    startMatch() { nsStartMatch(g); },
    startPenalty() { nsStartPenalty(g); },
    setScene(s) {
      if (s === 'title') { g = nsNewGame('match', g.difficulty); g.phase = 'title'; }
    },
  };
})();
