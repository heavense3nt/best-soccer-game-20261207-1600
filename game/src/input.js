// Nusantara Strikers — input: keyboard + mouse, dengan justPressed per frame.
'use strict';

class NSInput {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // tombol yang baru ditekan sejak frame terakhir
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this._canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (NS_CONFIG.W / r.width);
      this.mouse.y = (e.clientY - r.top) * (NS_CONFIG.H / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (NS_CONFIG.W / r.width);
      this.mouse.y = (e.clientY - r.top) * (NS_CONFIG.H / r.height);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    window.addEventListener('blur', () => { this.keys.clear(); });
  }

  down(...names) { return names.some((n) => this.keys.has(n)); }
  hit(...names) { return names.some((n) => this.pressed.has(n)); }

  // Sumbu gerak -1..1 dari WASD / panah.
  axis() {
    let x = 0, y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  sprint() { return this.down('Shift'); }
  kickHeld() { return this.down(' '); }
  kickHit() { return this.hit(' '); }
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}
