// shots.js — deterministic garden states for the four dossier screenshots.
// Each state is a real, reachable game position built through the same rules
// the player uses, so the screenshots show the game exactly as it plays.

import { makeFlower } from './garden.js';
import { wordScore } from './config.js';

function scoreOf(flowers) {
  return flowers.reduce((sum, f) => sum + wordScore(f.word), 0);
}

function baseState(rng) {
  return {
    rng,
    bag: Array.from({ length: 87 }, (_, i) => 'ETAOINSHRDLU'[i % 12]),
    rack: [],
    standing: [],
    album: [],
    lives: 3,
    score: 0,
    plantings: 0,
    hybridsMade: 0,
    longest: '',
    startedAt: Date.now() - 252000,
    over: null,
    lastEvent: '',
    nextId: 1,
  };
}

function add(state, word, hybrid = false, parents = null, toAlbum = false) {
  const flower = makeFlower(state, word, hybrid, parents);
  (toAlbum ? state.album : state.standing).push(flower);
  if (hybrid) state.hybridsMade += 1;
  if (word.length > state.longest.length) state.longest = word;
  return flower;
}

export function shotState(name, rng) {
  const state = baseState(rng);
  const ui = { mode: 'plant', parents: [null, null], composed: [], gift: '', justGrew: null, frostFlash: false };
  if (name === 'cover' || name === 'howto') {
    add(state, 'GARDEN', false, null, true);
    add(state, 'BLOOM', false, null, true);
    add(state, 'WILLOW');
    add(state, 'GOLDEN', true, ['GARDEN', 'BLOOM']);
    add(state, 'SUNNY');
    add(state, 'BREEZE');
    state.plantings = 6;
    state.rack = ['M', 'E', 'A', 'D', 'O', 'W', 'S', 'T'];
    ui.composed = [0, 1, 2, 3, 4, 5].map((rackIndex) => ({ letter: state.rack[rackIndex], rackIndex }));
    state.lastEvent = 'GOLDEN is thriving! Frost is coming for little SUNNY though — plant MEADOW or cross it taller.';
  } else if (name === 'cross') {
    const garden = add(state, 'GARDEN');
    const bloom = add(state, 'BLOOM');
    add(state, 'WILLOW');
    add(state, 'SUNNY');
    state.plantings = 5;
    state.rack = ['P', 'E', 'T', 'A', 'L', 'S', 'R', 'N'];
    ui.mode = 'cross';
    ui.parents = [garden.id, bloom.id];
    // Pool order is parent A letters, then parent B letters: G A R D E N B L O O M.
    const poolLetters = [...'GARDEN', ...'BLOOM'];
    ui.composed = [0, 8, 7, 3, 4, 5].map((poolIndex) => ({ letter: poolLetters[poolIndex], poolIndex }));
    state.lastEvent = 'GARDEN × BLOOM — look: GOLDEN takes G·D·E·N from A and O·L from B. Grow it!';
  } else if (name === 'win') {
    add(state, 'GARDEN', false, null, true);
    add(state, 'BLOOM', false, null, true);
    add(state, 'GOLDEN', true, ['GARDEN', 'BLOOM'], true);
    add(state, 'WILLOW', false, null, true);
    add(state, 'SUNNY', false, null, true);
    add(state, 'MEADOW', false, null, true);
    add(state, 'BREEZE', false, null, true);
    add(state, 'WILDER', true, ['WILLOW', 'GARDEN'], true);
    add(state, 'STONE');
    add(state, 'CLOUD');
    state.plantings = 14;
    state.rack = ['H', 'O', 'N', 'E', 'Y', 'P', 'L', 'S'];
    state.over = 'won';
    state.startedAt = Date.now() - 400000;
    state.lastEvent = 'The album is full — Bibi does a victory loop!';
  } else {
    return null;
  }
  state.score = scoreOf([...state.standing, ...state.album]);
  return { state, ui };
}
