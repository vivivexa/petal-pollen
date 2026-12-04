// ui.js — everything the player reads around the garden: status pills, the word
// being composed, rack and pollen-pool tiles, live previews, Bibi's speech bubble,
// the pressed-flower album strip, and the how-to / end-of-game panels.

import { ALBUM_GOAL, FROST_HEIGHT, HYBRID_GOAL, LETTER_VALUE, MIN_WORD, petalClass, wordHeight, wordScore } from './config.js';
import { albumHybrids, frostIn, shortestStanding } from './garden.js';
import { childProblem, inheritance, isWord } from './words.js';
import { PETAL_HEX, miniFlowerSVG } from './render.js';

const $ = (id) => document.getElementById(id);

export function tileHTML(letter, opts = {}) {
  const cls = petalClass(letter);
  const dot = cls === 'gold' ? PETAL_HEX.gold : cls === 'pink' ? PETAL_HEX.pink : PETAL_HEX.violet;
  const source = opts.source ? `<span class="tile-source source-${opts.source}">${opts.source === 'gift' ? 'gift' : opts.source}</span>` : '';
  return `<button type="button" class="tile${opts.used ? ' used' : ''}${opts.source ? ` from-${opts.source}` : ''}" data-tile="${opts.index}" ${opts.used ? 'disabled' : ''} aria-label="Letter ${letter}">
    <span class="tile-letter">${letter}</span>
    <span class="tile-value">${LETTER_VALUE[letter]}</span>
    <span class="tile-dot" style="background:${dot}"></span>${source}
  </button>`;
}

export function renderStatus(state) {
  const shortest = shortestStanding(state);
  const frostText = shortest
    ? `Frost in ${frostIn(state)} planting${frostIn(state) === 1 ? '' : 's'} · shortest ${shortest.word} h${shortest.height} — ${shortest.height < FROST_HEIGHT ? `wilts under ${FROST_HEIGHT}!` : `safe (wilts only under ${FROST_HEIGHT})`}`
    : `Frost in ${frostIn(state)} plantings · no blooms to test yet`;
  $('status').innerHTML = `
    <span class="pill pill-album">Album ${state.album.length}/${ALBUM_GOAL} · hybrids ${albumHybrids(state)}/${HYBRID_GOAL}</span>
    <span class="pill pill-frost">${frostText}</span>
    <span class="pill">Lives ${'♥'.repeat(state.lives)}${'♡'.repeat(Math.max(0, 3 - state.lives))}</span>
    <span class="pill">Petal score ${state.score}</span>
    <span class="pill">Tiles left ${state.bag.length}</span>`;
  $('bibi-text').textContent = state.lastEvent;
  $('album-strip').innerHTML = state.album.length
    ? state.album.map((f) => `<span class="album-item">${miniFlowerSVG(f)}<span>${f.word}${f.hybrid ? ' ★' : ''}</span></span>`).join('')
    : '<span class="album-empty">Album is empty — press flowers by crossing them or filling the garden.</span>';
}

export function plantPreview(state, word) {
  if (!word) return 'Pick tiles or type a word — 3+ letters, then Plant it.';
  if (word.length < MIN_WORD) return `${word} — needs ${MIN_WORD}+ letters.`;
  if (!isWord(word)) return `${word} — not in the garden dictionary.`;
  const h = wordHeight(word);
  const frost = h >= FROST_HEIGHT ? `safe from frost (≥${FROST_HEIGHT})` : `frost would wilt it (<${FROST_HEIGHT}) — cross it taller first`;
  return `${word} → height ${h} · +${wordScore(word)} petals · ✓ valid word · ${frost}`;
}

export function crossPreview(state, ui) {
  const [idA, idB] = ui.parents;
  const a = state.standing.find((f) => f.id === idA);
  const b = state.standing.find((f) => f.id === idB);
  if (!a) return 'Cross-pollinate: click a flower in the garden to choose parent A.';
  if (!b) return `Parent A is ${a.word}. Click a second flower for parent B.`;
  const word = ui.composed.map((t) => t.letter).join('');
  const giftNote = ui.gift ? ` Bibi's pollen gift: +${ui.gift.split('').join(' +')} (gold tiles).` : '';
  if (!word) return `${a.word} × ${b.word}: build a child word from their letters — it must use letters from both parents and differ from each.${giftNote}`;
  const problem = childProblem(word, a.word, b.word, ui.gift);
  const origins = inheritance(word, a.word, b.word);
  const fromA = [...word].filter((_, i) => origins[i] === 'A');
  const fromB = [...word].filter((_, i) => origins[i] === 'B');
  const fromGift = [...word].filter((_, i) => origins[i] === 'gift');
  const parts = [];
  if (fromA.length) parts.push(`${fromA.join('·')} from ${a.word} (A)`);
  if (fromB.length) parts.push(`${fromB.join('·')} from ${b.word} (B)`);
  if (fromGift.length) parts.push(`${fromGift.join('·')} from Bibi's gift`);
  const inherit = parts.join(' · ');
  if (problem === 'same-as-parent') return `${word} — a child cannot be identical to a parent. ${inherit}`;
  if (problem === 'not-a-word') return `${word} — not in the garden dictionary. ${inherit}`;
  if (problem === 'letters-missing') return `${word} — those letters are not in the parents' pool. ${inherit}`;
  if (problem === 'no-parent-a') return `${word} — no letters from parent A (${a.word}) yet. ${inherit}`;
  if (problem === 'no-parent-b') return `${word} — no letters from parent B (${b.word}) yet. ${inherit}`;
  return `${word} — ${inherit} · ✓ valid hybrid · height ${wordHeight(word, true)} · +${wordScore(word)} petals${giftNote}`;
}

export function composedHTML(state, ui) {
  const word = ui.composed.map((t) => t.letter).join('');
  if (ui.mode === 'cross' && ui.parents[0] && ui.parents[1]) {
    const a = state.standing.find((f) => f.id === ui.parents[0]);
    const b = state.standing.find((f) => f.id === ui.parents[1]);
    if (a && b) {
      const origins = inheritance(word, a.word, b.word);
      return [...word].map((ch, i) => `<span class="slot slot-${origins[i]}">${ch}</span>`).join('')
        || '<span class="slot slot-empty">·</span>';
    }
  }
  if (!word) return '<span class="slot slot-empty">·</span>';
  return [...word].map((ch) => `<span class="slot">${ch}</span>`).join('');
}

export function poolTiles(state, ui) {
  const a = state.standing.find((f) => f.id === ui.parents[0]);
  const b = state.standing.find((f) => f.id === ui.parents[1]);
  if (!a || !b) return [];
  const tiles = [
    ...[...a.word].map((letter) => ({ letter, source: 'A' })),
    ...[...b.word].map((letter) => ({ letter, source: 'B' })),
    ...[...ui.gift].map((letter) => ({ letter, source: 'gift' })),
  ];
  return tiles;
}

export function renderCompose(state, ui) {
  $('composed').innerHTML = composedHTML(state, ui);
  $('preview').textContent = ui.mode === 'cross' ? crossPreview(state, ui) : plantPreview(state, ui.composed.map((t) => t.letter).join(''));
  $('preview').classList.toggle('preview-ok', previewIsOk(state, ui));
  if (ui.mode === 'cross') {
    const tiles = poolTiles(state, ui);
    $('rack-label').textContent = tiles.length ? 'Pollen pool — letters from both parents' : 'Pollen pool';
    $('rack').innerHTML = tiles.length
      ? tiles.map((t, i) => tileHTML(t.letter, { index: i, source: t.source, used: ui.composed.some((c) => c.poolIndex === i) })).join('')
      : '<span class="rack-hint">Choose two parents in the garden above.</span>';
  } else {
    $('rack-label').textContent = 'Your rack — every rack hides a plantable word';
    $('rack').innerHTML = state.rack.map((letter, i) => tileHTML(letter, { index: i, used: ui.composed.some((c) => c.rackIndex === i) })).join('');
  }
  $('btn-plant').textContent = ui.mode === 'cross' ? 'Grow hybrid' : 'Plant word';
  $('btn-plant').disabled = !previewIsOk(state, ui) || Boolean(state.over);
  $('btn-cross').textContent = ui.mode === 'cross' ? 'Back to planting' : 'Cross-pollinate';
  $('btn-cross').disabled = state.standing.length < 2 || Boolean(state.over);
}

export function previewIsOk(state, ui) {
  const word = ui.composed.map((t) => t.letter).join('');
  if (ui.mode === 'cross') {
    const a = state.standing.find((f) => f.id === ui.parents[0]);
    const b = state.standing.find((f) => f.id === ui.parents[1]);
    if (!a || !b) return false;
    return childProblem(word, a.word, b.word, ui.gift) === null;
  }
  return word.length >= MIN_WORD && isWord(word);
}

export function howtoHTML() {
  return `
  <h2>How to play Petal &amp; Pollen</h2>
  <div class="howto-cols">
    <div>
      <h3>Plant words, grow flowers</h3>
      <p>Click rack tiles (or type) to build a word of 3+ letters, then <b>Plant word</b>. The word blooms in a garden bed: <b>stem height = word length</b>, and each letter becomes a petal — <span class="swatch" style="background:${PETAL_HEX.gold}"></span> gold for rare letters (J Q X Z V K), <span class="swatch" style="background:${PETAL_HEX.pink}"></span> pink for vowels, <span class="swatch" style="background:${PETAL_HEX.violet}"></span> violet / <span class="swatch" style="background:${PETAL_HEX.blue}"></span> blue for other consonants. Rare letters score more petals. Every rack hides at least one plantable word — use <b>Hint</b> if stuck, <b>Swap rack</b> burns 4 bag tiles for a fresh rack.</p>
      <h3>Frost and lives</h3>
      <p>Every 4 plantings, frost tests your <b>shortest</b> standing bloom: under height ${FROST_HEIGHT} it wilts and you lose a life (3 lives). The frost pill always warns you. Plant long words, or cross short ones taller before the frost.</p>
    </div>
    <div>
      <h3>The twist: breed your words</h3>
      <p>Press <b>Cross-pollinate</b>, pick two standing flowers as parents A and B, then build a <b>child word</b> from their combined letters. The child must use letters from <b>both</b> parents and cannot equal either parent. Watch the inheritance preview colour each letter by its parent:</p>
      <p class="howto-example"><b>GARDEN</b> (A) × <b>BLOOM</b> (B) → <span class="slot slot-A">G</span><span class="slot slot-B">O</span><span class="slot slot-B">L</span><span class="slot slot-A">D</span><span class="slot slot-A">E</span><span class="slot slot-A">N</span> <b>GOLDEN</b> — a taller hybrid (height +2) wearing both parents' petal colours with a gold ★ centre. Parents retire to the album. If the parents alone cannot make a child, Bibi gifts extra pollen letters (gold tiles) until one exists.</p>
      <h3>Win</h3>
      <p>Fill the album with <b>${ALBUM_GOAL} pressed flowers including ${HYBRID_GOAL} hybrids ★</b>. Flowers reach the album by parenting a hybrid, or when you plant into a full garden (the oldest bloom is pressed). Lose if 3 blooms wilt or the pollen bag runs dry.</p>
      <h3>Controls</h3>
      <p>Click tiles / flowers · type letters · <b>Backspace</b> undo · <b>Enter</b> plant or grow hybrid · <b>Esc</b> clear · <b>Shuffle</b> reorders the rack.</p>
    </div>
  </div>
  <button type="button" class="btn btn-primary" data-close="howto">Back to the garden</button>`;
}

export function endHTML(state) {
  const secs = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
  const time = `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`;
  const won = state.over === 'won';
  const title = won ? 'The album is complete!' : 'The garden rests until spring';
  const line = won
    ? `Bibi loops the loop: ${ALBUM_GOAL} pressed flowers with ${albumHybrids(state)} hybrids among them.`
    : state.lastEvent;
  return `
  <h2>${title}</h2>
  <p>${line}</p>
  <div class="end-album">${state.album.map((f) => `<span class="album-item big">${miniFlowerSVG(f)}<span>${f.word}${f.hybrid ? ' ★' : ''}</span></span>`).join('') || '<span>No flowers were pressed this season.</span>'}</div>
  <div class="end-stats">
    <span>Album <b>${state.album.length}/${ALBUM_GOAL}</b></span>
    <span>Hybrids pressed <b>${albumHybrids(state)}/${HYBRID_GOAL}</b></span>
    <span>Hybrids grown <b>${state.hybridsMade}</b></span>
    <span>Longest word <b>${state.longest || '—'}</b></span>
    <span>Petal score <b>${state.score}</b></span>
    <span>Time <b>${time}</b></span>
  </div>
  <button type="button" class="btn btn-primary" data-close="end" data-restart="1">Play again</button>`;
}
