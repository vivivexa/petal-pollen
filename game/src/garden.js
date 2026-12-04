// garden.js — the rules of the garden: planting words as flowers, Bibi's
// cross-pollination with letter inheritance, frost, the album and the score.
// Pure state transitions only; rendering and input live in their own files.

import {
  ALBUM_GOAL, FROST_EVERY, FROST_HEIGHT, GARDEN_SLOTS, HYBRID_GOAL, LIVES,
  MIN_WORD, SWAP_COST, petalColours, wordHeight, wordScore,
} from './config.js';
import { childProblem, findChildWord, isWord, letterCounts } from './words.js';
import { dealRack, freshBag, refillRack, swapRack } from './bag.js';

export function newGame(rng = Math.random) {
  const bag = freshBag(rng);
  return {
    rng,
    bag,
    rack: dealRack(bag, rng),
    standing: [],        // flowers in the garden beds
    album: [],           // retired flowers pressed into the album
    lives: LIVES,
    score: 0,
    plantings: 0,        // total plantings; frost strikes every FROST_EVERY
    hybridsMade: 0,
    longest: '',
    startedAt: Date.now(),
    over: null,          // null | 'won' | 'wilted' | 'empty-bag'
    lastEvent: 'Bibi hums: plant your first word!',
    nextId: 1,
  };
}

export function makeFlower(state, word, hybrid = false, parents = null) {
  let petals = petalColours(word);
  if (hybrid && parents) {
    // A hybrid wears both parents' colours in turn; its own rare letters stay gold.
    const aCols = petalColours(parents[0]);
    const bCols = petalColours(parents[1]);
    petals = petals.map((own, i) => (own === 'gold' ? 'gold' : (i % 2 === 0 ? aCols[i % aCols.length] : bCols[i % bCols.length])));
  }
  const flower = {
    id: state.nextId,
    word,
    hybrid,
    parents,
    height: wordHeight(word, hybrid),
    petals,
    score: wordScore(word),
  };
  state.nextId += 1;
  return flower;
}

export function shortestStanding(state) {
  if (!state.standing.length) return null;
  return state.standing.reduce((a, b) => (b.height < a.height ? b : a));
}

export function frostIn(state) {
  return FROST_EVERY - (state.plantings % FROST_EVERY);
}

export function albumHybrids(state) {
  return state.album.filter((f) => f.hybrid).length;
}

function checkEnd(state) {
  if (state.album.length >= ALBUM_GOAL && albumHybrids(state) >= HYBRID_GOAL) {
    state.over = 'won';
    state.lastEvent = 'The album is full — Bibi does a victory loop!';
  } else if (state.lives <= 0) {
    state.over = 'wilted';
    state.lastEvent = 'Three blooms wilted. The garden rests until spring.';
  } else if (!state.bag.length && state.rack.length < MIN_WORD) {
    state.over = 'empty-bag';
    state.lastEvent = 'The pollen bag is empty. The garden rests until spring.';
  }
}

// Frost tests the shortest standing bloom; under the threshold it wilts.
function runFrost(state) {
  const victim = shortestStanding(state);
  if (!victim) return 'frost-clear';
  if (victim.height < FROST_HEIGHT) {
    state.standing = state.standing.filter((f) => f.id !== victim.id);
    state.lives -= 1;
    state.lastEvent = `Frost! ${victim.word} (height ${victim.height}) wilted — ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left.`;
    return 'frost-wilt';
  }
  state.lastEvent = `Frost came, but ${victim.word} (height ${victim.height}) stood tall. All safe!`;
  return 'frost-safe';
}

function afterPlanting(state) {
  state.plantings += 1;
  let frost = null;
  if (state.plantings % FROST_EVERY === 0) frost = runFrost(state);
  checkEnd(state);
  return frost;
}

// Plant a word from the rack. Returns { ok } or { ok:false, reason }.
export function plantWord(state, word) {
  const w = String(word).toUpperCase();
  if (state.over) return { ok: false, reason: 'game-over' };
  if (w.length < MIN_WORD) return { ok: false, reason: 'too-short' };
  if (!isWord(w)) return { ok: false, reason: 'not-a-word' };
  const pool = letterCounts(state.rack.join(''));
  const need = letterCounts(w);
  if (!Object.entries(need).every(([ch, n]) => (pool[ch] ?? 0) >= n)) {
    return { ok: false, reason: 'letters-missing' };
  }
  for (const ch of w) state.rack.splice(state.rack.indexOf(ch), 1);
  const flower = makeFlower(state, w);
  state.standing.push(flower);
  state.score += flower.score;
  if (w.length > state.longest.length) state.longest = w;
  let retired = null;
  if (state.standing.length > GARDEN_SLOTS) {
    retired = state.standing.shift();
    state.album.push(retired);
  }
  refillRack(state.rack, state.bag, state.rng);
  state.lastEvent = retired
    ? `${w} blooms! ${retired.word} was pressed into the album.`
    : `${w} blooms — height ${flower.height}, +${flower.score} petals.`;
  const frost = afterPlanting(state);
  return { ok: true, flower, retired, frost };
}

// Cross two standing flowers. The child must inherit letters from both parents
// and differ from each; the parents retire to the album and the hybrid stands taller.
export function crossFlowers(state, idA, idB, childWord, giftLetters = '') {
  if (state.over) return { ok: false, reason: 'game-over' };
  const a = state.standing.find((f) => f.id === idA);
  const b = state.standing.find((f) => f.id === idB);
  if (!a || !b || a.id === b.id) return { ok: false, reason: 'pick-two' };
  const w = String(childWord).toUpperCase();
  const problem = childProblem(w, a.word, b.word, giftLetters);
  if (problem) return { ok: false, reason: problem };
  const child = makeFlower(state, w, true, [a.word, b.word]);
  state.standing = state.standing.filter((f) => f.id !== a.id && f.id !== b.id);
  state.album.push(a, b);
  state.standing.push(child);
  state.hybridsMade += 1;
  state.score += child.score;
  if (w.length > state.longest.length) state.longest = w;
  state.lastEvent = `${a.word} × ${b.word} → ${w}! A hybrid, height ${child.height}. Parents pressed into the album.`;
  const frost = afterPlanting(state);
  return { ok: true, child, frost };
}

// Bibi guarantees a child exists: if the parents' letters alone cannot make
// one, she gifts extra pollen letters until a valid child word appears.
export function pollenGift(state, wordA, wordB) {
  let gift = '';
  let child = findChildWord(wordA, wordB, gift, state.rng);
  const gifts = ['E', 'A', 'R', 'S', 'T', 'O', 'N', 'L'];
  let i = 0;
  while (!child && i < gifts.length) {
    gift += gifts[i];
    i += 1;
    child = findChildWord(wordA, wordB, gift, state.rng);
  }
  return { gift, child };
}

export function swapPlayerRack(state) {
  if (state.over) return { ok: false, reason: 'game-over' };
  if (state.bag.length < SWAP_COST + 3) return { ok: false, reason: 'bag-low' };
  state.rack = swapRack(state.rack, state.bag, SWAP_COST, state.rng);
  state.lastEvent = `Fresh rack dealt (−${SWAP_COST} tiles from the bag).`;
  return { ok: true };
}
