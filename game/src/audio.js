// audio.js — tiny generated garden sounds (WebAudio oscillators, no audio files):
// a soft pluck when a tile is picked, a rising bloom chord, a frost shiver.

let ctx = null;
let enabled = true;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSound(on) {
  enabled = on;
}

export function soundOn() {
  return enabled;
}

function tone(freq, start, dur, type = 'sine', gain = 0.08) {
  if (!enabled || !ensureCtx()) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function playPick() {
  tone(620, 0, 0.09, 'triangle', 0.05);
}

export function playBloom(hybrid = false) {
  tone(392, 0, 0.22, 'sine', 0.07);
  tone(523, 0.07, 0.24, 'sine', 0.07);
  tone(659, 0.14, 0.28, 'sine', 0.07);
  if (hybrid) tone(784, 0.21, 0.34, 'triangle', 0.06);
}

export function playBuzz() {
  tone(196, 0, 0.12, 'sawtooth', 0.02);
  tone(185, 0.05, 0.12, 'sawtooth', 0.02);
}

export function playFrost() {
  tone(1175, 0, 0.3, 'sine', 0.05);
  tone(880, 0.08, 0.34, 'sine', 0.04);
}

export function playWilt() {
  tone(330, 0, 0.3, 'triangle', 0.06);
  tone(262, 0.12, 0.36, 'triangle', 0.05);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.06));
}

export function playReject() {
  tone(220, 0, 0.14, 'square', 0.03);
}
