// main.js — orchestration: owns the game state, wires clicks and keys to the
// garden rules, and re-renders after every move. Screenshot states (?shot=)
// swap in a deterministic position from shots.js instead of a fresh game.

import { crossFlowers, newGame, plantWord, pollenGift, swapPlayerRack } from './garden.js';
import { findChildWord, findWordInRack } from './words.js';
import { makeRng, shuffle } from './bag.js';
import { gardenSVG } from './render.js';
import { endHTML, howtoHTML, poolTiles, previewIsOk, renderCompose, renderStatus } from './ui.js';
import { playBloom, playBuzz, playFrost, playPick, playReject, playWin, playWilt, setSound, soundOn } from './audio.js';
import { shotState } from './shots.js';

const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 20261204);
let state;
let ui;
const shot = params.get('shot');
const shotData = shot ? shotState(shot, rng) : null;
if (shotData) {
  ({ state, ui } = shotData);
  document.body.classList.add('shot');
} else {
  state = newGame(rng);
  ui = { mode: 'plant', parents: [null, null], composed: [], gift: '', justGrew: null, frostFlash: false };
}

const $ = (id) => document.getElementById(id);

function render() {
  $('garden').innerHTML = gardenSVG(state, ui);
  renderStatus(state);
  renderCompose(state, ui);
  document.querySelectorAll('.flower').forEach((el) => {
    el.addEventListener('click', () => pickParent(Number(el.dataset.flower)));
  });
  document.querySelectorAll('#rack .tile').forEach((el) => {
    el.addEventListener('click', () => pickTile(Number(el.dataset.tile)));
  });
}

function clearComposed() {
  ui.composed = [];
}

function pickTile(index) {
  if (state.over) return;
  if (ui.mode === 'cross') {
    const tiles = poolTiles(state, ui);
    if (!tiles[index] || ui.composed.some((c) => c.poolIndex === index)) return;
    ui.composed.push({ letter: tiles[index].letter, poolIndex: index });
  } else {
    if (!state.rack[index] || ui.composed.some((c) => c.rackIndex === index)) return;
    ui.composed.push({ letter: state.rack[index], rackIndex: index });
  }
  playPick();
  render();
}

function pickParent(flowerId) {
  if (state.over) return;
  if (ui.mode !== 'cross') {
    ui.mode = 'cross';
    ui.parents = [flowerId, null];
    clearComposed();
    state.lastEvent = 'Cross-pollination! Now click a second flower for parent B.';
    playBuzz();
    render();
    return;
  }
  if (ui.parents[0] === flowerId) {
    ui.parents = [ui.parents[1], null];
    ui.gift = '';
    clearComposed();
  } else if (ui.parents[1] === flowerId) {
    ui.parents[1] = null;
    ui.gift = '';
    clearComposed();
  } else if (!ui.parents[0]) {
    ui.parents[0] = flowerId;
  } else if (!ui.parents[1]) {
    ui.parents[1] = flowerId;
    const a = state.standing.find((f) => f.id === ui.parents[0]);
    const b = state.standing.find((f) => f.id === ui.parents[1]);
    const { gift } = pollenGift(state, a.word, b.word);
    ui.gift = gift;
    clearComposed();
    state.lastEvent = gift
      ? `${a.word} × ${b.word} needs a little help — Bibi gifts pollen letters ${gift.split('').join(' + ')} (gold tiles).`
      : `${a.word} × ${b.word} — build their child from the pollen pool!`;
    playBuzz();
  } else {
    ui.parents = [ui.parents[1], flowerId];
    const a = state.standing.find((f) => f.id === ui.parents[0]);
    const b = state.standing.find((f) => f.id === ui.parents[1]);
    ui.gift = pollenGift(state, a.word, b.word).gift;
    clearComposed();
  }
  render();
}

function doPlantOrGrow() {
  if (!previewIsOk(state, ui)) { playReject(); return; }
  const word = ui.composed.map((t) => t.letter).join('');
  ui.frostFlash = false;
  if (ui.mode === 'cross') {
    const res = crossFlowers(state, ui.parents[0], ui.parents[1], word, ui.gift);
    if (!res.ok) { playReject(); render(); return; }
    ui.justGrew = res.child.id;
    ui.mode = 'plant';
    ui.parents = [null, null];
    ui.gift = '';
    playBloom(true);
    afterMove(res.frost);
  } else {
    const res = plantWord(state, word);
    if (!res.ok) { playReject(); render(); return; }
    ui.justGrew = res.flower.id;
    playBloom(false);
    afterMove(res.frost);
  }
  clearComposed();
  render();
  if (state.over) showEnd();
}

function afterMove(frost) {
  if (frost === 'frost-wilt') { playWilt(); ui.frostFlash = true; }
  else if (frost) { playFrost(); ui.frostFlash = true; }
  if (state.over === 'won') playWin();
  setTimeout(() => { ui.justGrew = null; ui.frostFlash = false; render(); }, 1600);
}

function doHint() {
  if (state.over) return;
  if (ui.mode === 'cross') {
    const a = state.standing.find((f) => f.id === ui.parents[0]);
    const b = state.standing.find((f) => f.id === ui.parents[1]);
    if (!a || !b) { state.lastEvent = 'Pick two parents first, then Bibi can hint a child.'; render(); return; }
    const child = findChildWord(a.word, b.word, ui.gift, state.rng);
    if (!child) { state.lastEvent = 'No child word hides here — try other parents.'; render(); return; }
    const tiles = poolTiles(state, ui);
    const used = new Set();
    ui.composed = [...child].map((letter) => {
      const poolIndex = tiles.findIndex((t, i) => t.letter === letter && !used.has(i));
      used.add(poolIndex);
      return { letter, poolIndex };
    });
    state.lastEvent = `Bibi hints: ${child} — check the inheritance colours, then grow it.`;
  } else {
    const word = findWordInRack(state.rack, state.rng);
    if (!word) { state.lastEvent = 'No word hides in this rack — swap it!'; render(); return; }
    const used = new Set();
    ui.composed = [...word].map((letter) => {
      const rackIndex = state.rack.findIndex((t, i) => t === letter && !used.has(i));
      used.add(rackIndex);
      return { letter, rackIndex };
    });
    state.lastEvent = `Bibi hints: ${word} is hiding in your rack.`;
  }
  playBuzz();
  render();
}

function showEnd() {
  $('end-panel').innerHTML = endHTML(state);
  $('end-overlay').classList.add('open');
  wirePanelButtons();
}

function wirePanelButtons() {
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $(`${btn.dataset.close}-overlay`).classList.remove('open');
      if (btn.dataset.restart) restart();
    });
  });
}

function restart() {
  state = newGame(rng);
  ui = { mode: 'plant', parents: [null, null], composed: [], gift: '', justGrew: null, frostFlash: false };
  $('end-overlay').classList.remove('open');
  render();
}

$('btn-plant').addEventListener('click', doPlantOrGrow);
$('btn-clear').addEventListener('click', () => { clearComposed(); render(); });
$('btn-shuffle').addEventListener('click', () => { shuffle(state.rack, state.rng); clearComposed(); render(); });
$('btn-hint').addEventListener('click', doHint);
$('btn-swap').addEventListener('click', () => {
  const res = swapPlayerRack(state);
  if (!res.ok) { state.lastEvent = 'The pollen bag is too low to swap racks.'; playReject(); }
  clearComposed();
  render();
});
$('btn-cross').addEventListener('click', () => {
  if (ui.mode === 'cross') {
    ui.mode = 'plant';
    ui.parents = [null, null];
    ui.gift = '';
    state.lastEvent = 'Back to planting. Click any flower to start a cross instead.';
  } else {
    ui.mode = 'cross';
    ui.parents = [null, null];
    state.lastEvent = 'Cross-pollination! Click a flower for parent A.';
    playBuzz();
  }
  clearComposed();
  render();
});
$('btn-howto').addEventListener('click', () => { $('howto-overlay').classList.add('open'); });
$('btn-sound').addEventListener('click', () => {
  setSound(!soundOn());
  $('btn-sound').textContent = soundOn() ? '♪ Sound on' : '♪ Sound off';
});
$('btn-restart').addEventListener('click', restart);

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { clearComposed(); render(); return; }
  if (ev.key === 'Enter') { doPlantOrGrow(); return; }
  if (ev.key === 'Backspace') { ui.composed.pop(); render(); return; }
  const letter = ev.key.toUpperCase();
  if (/^[A-Z]$/.test(letter) && !state.over) {
    if (ui.mode === 'cross') {
      const tiles = poolTiles(state, ui);
      const index = tiles.findIndex((t, i) => t.letter === letter && !ui.composed.some((c) => c.poolIndex === i));
      if (index !== -1) pickTile(index);
    } else {
      const index = state.rack.findIndex((t, i) => t === letter && !ui.composed.some((c) => c.rackIndex === i));
      if (index !== -1) pickTile(index);
    }
  }
});

$('howto-panel').innerHTML = howtoHTML();
wirePanelButtons();
render();
if (shot === 'howto') $('howto-overlay').classList.add('open');
if (shot === 'win') showEnd();
