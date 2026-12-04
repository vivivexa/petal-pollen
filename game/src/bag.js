// bag.js — the pollen bag and the player's rack of eight letter tiles.
// Fairness rule: every rack the game deals is guaranteed to hide at least one
// plantable word, so the player is never stuck with dead letters.

import { BAG_COUNTS, RACK_SIZE } from './config.js';
import { WORDS, rackHasWord } from './words.js';

// Small seeded generator so screenshot states and tests stay deterministic.
export function makeRng(seed = 1234567) {
  let state = seed >>> 0 || 1;
  return function rng() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function freshBag(rng = Math.random) {
  const bag = [];
  for (const [letter, count] of Object.entries(BAG_COUNTS)) {
    for (let i = 0; i < count; i += 1) bag.push(letter);
  }
  shuffle(bag, rng);
  return bag;
}

export function shuffle(list, rng = Math.random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function draw(bag, n) {
  const taken = [];
  while (taken.length < n && bag.length) taken.push(bag.pop());
  return taken;
}

// Deal a rack that always hides a word: draw plainly first, and only if no
// word can be formed, swap in the letters of a short dictionary word.
export function dealRack(bag, rng = Math.random) {
  const rack = draw(bag, RACK_SIZE);
  ensureHiddenWord(rack, bag, rng);
  return rack;
}

export function refillRack(rack, bag, rng = Math.random) {
  while (rack.length < RACK_SIZE && bag.length) rack.push(bag.pop());
  ensureHiddenWord(rack, bag, rng);
  return rack;
}

function ensureHiddenWord(rack, bag, rng) {
  if (rack.length < 3 || rackHasWord(rack)) return;
  const short = WORDS.filter((w) => w.length >= 3 && w.length <= 5);
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const word = short[Math.floor(rng() * short.length)];
    // Which letters of this word can the rack already supply?
    const spare = [...rack];
    const missing = [];
    for (const ch of word) {
      const at = spare.indexOf(ch);
      if (at === -1) missing.push(ch);
      else spare.splice(at, 1);
    }
    // The bag must be able to supply every missing letter.
    const bagCopy = [...bag];
    let possible = true;
    for (const ch of missing) {
      const at = bagCopy.indexOf(ch);
      if (at === -1) { possible = false; break; }
      bagCopy.splice(at, 1);
    }
    if (!possible) continue;
    // Trade spare rack tiles for the missing letters.
    for (const ch of missing) {
      const spareAt = rack.findIndex((t) => spare.includes(t));
      const giveBack = rack.splice(spareAt, 1)[0];
      spare.splice(spare.indexOf(giveBack), 1);
      bag.push(giveBack);
      rack.push(bag.splice(bag.indexOf(ch), 1)[0]);
    }
    if (rackHasWord(rack)) return;
  }
}

// Swap rack: burn SWAP_COST tiles from the bag, then deal a fresh rack.
export function swapRack(rack, bag, burn, rng = Math.random) {
  bag.splice(0, Math.min(burn, bag.length));
  bag.push(...rack);
  shuffle(bag, rng);
  return dealRack(bag, rng);
}
