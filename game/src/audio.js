// Nusantara Strikers — audio: semua suara disintesis WebAudio, tanpa file.
// Peluit, tendangan, sorakan penonton, klik tombol.
'use strict';

class NSSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._cheerNodes = [];
  }

  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (e) { /* audio opsional: game tetap jalan tanpa suara */ }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* abaikan */ }
  }

  _noise(dur, vol, filterFreq, q) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = filterFreq || 900;
      f.Q.value = q || 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch (e) { /* abaikan */ }
  }

  click() { this._tone(660, 0.07, 'triangle', 0.12); }
  kick(power) {
    const p = power == null ? 0.5 : power;
    this._tone(150, 0.12, 'sine', 0.25 + p * 0.3, 55);
    this._noise(0.08, 0.12 + p * 0.15, 500, 0.6);
  }
  whistle(times) {
    const n = times || 1;
    for (let i = 0; i < n; i++) {
      setTimeout(() => this._tone(2350, 0.28, 'square', 0.10), i * 340);
    }
  }
  cheer() {
    // Sorakan penonton: noise panjang + beberapa peluit kecil acak.
    this._noise(1.6, 0.30, 1000, 0.5);
    this._noise(1.1, 0.18, 1600, 0.7);
    for (let i = 0; i < 5; i++) {
      setTimeout(() => this._tone(900 + Math.random() * 900, 0.12, 'sine', 0.05), 120 + Math.random() * 900);
    }
  }
  groan() { this._noise(0.9, 0.16, 500, 0.6); }
  goalHorn() {
    this._tone(392, 0.5, 'sawtooth', 0.10);
    this._tone(523, 0.5, 'sawtooth', 0.10);
  }
}
