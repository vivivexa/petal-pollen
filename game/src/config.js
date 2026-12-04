// config.js — every tuning number and the letter-to-petal mapping for Petal & Pollen.
// Petals are read off the letters of a word: rare letters bloom gold, vowels pink,
// common consonants violet and blue in turn, so a flower's colours spell its word.

export const RACK_SIZE = 8;
export const GARDEN_SLOTS = 6;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const FROST_EVERY = 4;        // plantings between frosts
export const FROST_HEIGHT = 6;       // a bloom shorter than this wilts in frost
export const LIVES = 3;
export const ALBUM_GOAL = 8;
export const HYBRID_GOAL = 2;
export const HYBRID_BONUS = 2;       // hybrid vigour: extra stem height
export const SWAP_COST = 4;          // tiles burned by Swap rack

export const RARE = new Set('JQZXVK'.split(''));
export const VOWELS = new Set('AEIOU'.split(''));

// Petal score per letter: rare letters are worth the most, vowels the least.
export const LETTER_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// How many tiles of each letter the pollen bag holds.
export const BAG_COUNTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
  N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

export function petalClass(letter) {
  if (RARE.has(letter)) return 'gold';
  if (VOWELS.has(letter)) return 'pink';
  return 'violet';
}

// Petal colours for a word, one per letter; common consonants alternate violet/blue.
export function petalColours(word) {
  let turn = 0;
  return [...word].map((ch) => {
    const cls = petalClass(ch);
    if (cls !== 'violet') return cls;
    turn += 1;
    return turn % 2 === 1 ? 'violet' : 'blue';
  });
}

export function wordHeight(word, hybrid = false) {
  return word.length + (hybrid ? HYBRID_BONUS : 0);
}

export function wordScore(word) {
  return [...word].reduce((sum, ch) => sum + (LETTER_VALUE[ch] ?? 0), 0);
}
