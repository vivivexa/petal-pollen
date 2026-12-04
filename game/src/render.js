// render.js — draws the garden as inline SVG: sky, beds, and one flower per word.
// A flower's stem height is its word length (hybrids grow taller), its petals are
// coloured letter by letter, and its word sits on a label so the board reads at a glance.

import { GARDEN_SLOTS } from './config.js';

export const PETAL_HEX = {
  gold: '#f2b01e',
  pink: '#f08bb4',
  violet: '#8b6fd8',
  blue: '#5b8def',
};

const BED_X = [120, 300, 480, 660, 840, 1020];
const SOIL_Y = 204;

function petalRing(cx, cy, colours, radius, petalR) {
  const n = colours.length;
  return colours.map((c, i) => {
    const angle = (360 / n) * i - 90;
    const rad = (angle * Math.PI) / 180;
    const x = cx + Math.cos(rad) * radius;
    const y = cy + Math.sin(rad) * radius;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${petalR}" ry="${(petalR * 0.62).toFixed(1)}" fill="${PETAL_HEX[c]}" stroke="#ffffff" stroke-width="1.6" transform="rotate(${angle.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }).join('');
}

export function flowerSVG(flower, x, groundY = SOIL_Y, opts = {}) {
  const stemH = 26 + flower.height * 11;
  const headY = groundY - stemH;
  const headR = flower.hybrid ? 30 : 25;
  const centre = flower.hybrid ? '#f2b01e' : '#ffd94d';
  const ring = flower.hybrid ? `<circle cx="${x}" cy="${headY}" r="${headR + 7}" fill="none" stroke="#f2b01e" stroke-width="2.4" stroke-dasharray="5 4"/>` : '';
  const selected = opts.selected
    ? `<circle cx="${x}" cy="${headY}" r="${headR + 15}" fill="none" stroke="${opts.selected === 'A' ? '#e2547a' : '#6a4fd0'}" stroke-width="4"/><text x="${x + headR + 20}" y="${headY - headR + 2}" font-size="22" font-weight="800" fill="${opts.selected === 'A' ? '#e2547a' : '#6a4fd0'}">${opts.selected}</text>`
    : '';
  const labelW = Math.max(74, flower.word.length * 13 + 16);
  return `
  <g class="flower${opts.grow ? ' grow' : ''}" data-flower="${flower.id}">
    <path d="M ${x} ${groundY} C ${x - 5} ${groundY - stemH * 0.4}, ${x + 5} ${groundY - stemH * 0.7}, ${x} ${headY + 8}" fill="none" stroke="#3e8e4f" stroke-width="5" stroke-linecap="round"/>
    <path d="M ${x} ${groundY - stemH * 0.42} q -22 -4 -30 -18 q 20 -4 30 8" fill="#57b368"/>
    <path d="M ${x} ${groundY - stemH * 0.62} q 22 -4 30 -18 q -20 -4 -30 8" fill="#57b368"/>
    ${ring}${selected}
    ${petalRing(x, headY, flower.petals, headR * 0.78, headR * 0.52)}
    <circle cx="${x}" cy="${headY}" r="${headR * 0.44}" fill="${centre}" stroke="#e08a1e" stroke-width="2"/>
    ${flower.hybrid ? `<text x="${x}" y="${headY + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#7a4a00">★</text>` : ''}
    <g>
      <rect x="${x - labelW / 2}" y="${groundY + 8}" width="${labelW}" height="26" rx="7" fill="#fff8ea" stroke="#8a5a2b" stroke-width="1.8"/>
      <text x="${x}" y="${groundY + 26}" text-anchor="middle" font-size="16" font-weight="800" letter-spacing="1" fill="#4a2f14">${flower.word}</text>
    </g>
    <g>
      <circle cx="${x}" cy="${headY - headR - 16}" r="11" fill="#2f6b3c"/>
      <text x="${x}" y="${headY - headR - 11}" text-anchor="middle" font-size="13" font-weight="800" fill="#ffffff">${flower.height}</text>
    </g>
  </g>`;
}

export function beeSVG(x, y) {
  return `
  <g class="bee">
    <ellipse cx="${x - 14}" cy="${y - 16}" rx="13" ry="8" fill="#ffffff" opacity="0.85" transform="rotate(-24 ${x - 14} ${y - 16})"/>
    <ellipse cx="${x + 10}" cy="${y - 18}" rx="12" ry="7" fill="#ffffff" opacity="0.75" transform="rotate(20 ${x + 10} ${y - 18})"/>
    <ellipse cx="${x}" cy="${y}" rx="22" ry="16" fill="#ffd94d" stroke="#8a5a2b" stroke-width="2"/>
    <path d="M ${x - 8} ${y - 15} q 3 15 0 30" stroke="#4a2f14" stroke-width="5" fill="none"/>
    <path d="M ${x + 4} ${y - 16} q 3 16 0 32" stroke="#4a2f14" stroke-width="5" fill="none"/>
    <circle cx="${x + 13}" cy="${y - 3}" r="2.6" fill="#2b1c08"/>
    <path d="M ${x + 12} ${y + 4} q 4 3 8 1" stroke="#2b1c08" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M ${x + 8} ${y - 14} q 2 -8 8 -10" stroke="#2b1c08" stroke-width="1.8" fill="none"/>
    <circle cx="${x + 17}" cy="${y - 25}" r="3" fill="#e2547a"/>
  </g>`;
}

export function gardenSVG(state, ui) {
  const beds = BED_X.map((x, i) => `
    <ellipse cx="${x}" cy="${SOIL_Y + 4}" rx="72" ry="13" fill="#7a4a21"/>
    <ellipse cx="${x}" cy="${SOIL_Y}" rx="72" ry="11" fill="#96622e"/>
    ${state.standing[i] ? '' : `<text x="${x}" y="${SOIL_Y - 16}" text-anchor="middle" font-size="13" fill="#2f6b3c" font-style="italic">empty bed</text>`}`).join('');
  const flowers = state.standing.map((f, i) => {
    const sel = ui.parents[0] === f.id ? 'A' : ui.parents[1] === f.id ? 'B' : null;
    return flowerSVG(f, BED_X[i], SOIL_Y, { selected: sel, grow: ui.justGrew === f.id });
  }).join('');
  const frostSparkle = ui.frostFlash
    ? Array.from({ length: 26 }, (_, i) => {
      const x = 30 + ((i * 173) % 1140);
      const y = 26 + ((i * 89) % 200);
      return `<text x="${x}" y="${y}" font-size="${12 + (i % 3) * 5}" fill="#dff3ff">✦</text>`;
    }).join('')
    : '';
  return `
  <svg viewBox="0 0 1200 248" class="garden-svg" role="img" aria-label="Garden with ${state.standing.length} flowers">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#aee3ff"/><stop offset="0.7" stop-color="#dff6ff"/><stop offset="1" stop-color="#fff6d8"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="1200" height="248" fill="url(#sky)"/>
    <circle cx="64" cy="42" r="24" fill="#ffd94d" stroke="#f2b01e" stroke-width="3"/>
    <g fill="#ffffff" opacity="0.9">
      <ellipse cx="170" cy="46" rx="62" ry="16"/><ellipse cx="215" cy="37" rx="42" ry="13"/>
      <ellipse cx="560" cy="34" rx="54" ry="14"/><ellipse cx="600" cy="27" rx="36" ry="11"/>
    </g>
    <path d="M0 182 Q 300 156 620 176 T 1200 172 V248 H0 Z" fill="#8fd07a"/>
    <path d="M0 206 Q 340 190 700 202 T 1200 200 V248 H0 Z" fill="#6fb85c"/>
    ${beds}
    ${flowers}
    ${frostSparkle}
    ${beeSVG(1062, 150)}
  </svg>`;
}

export function miniFlowerSVG(flower) {
  const stemH = 16 + flower.height * 3;
  const headY = 44 - stemH;
  return `<svg viewBox="0 0 56 64" class="mini-flower" aria-hidden="true">
    <path d="M28 58 C 26 ${58 - stemH * 0.5}, 30 ${58 - stemH * 0.7}, 28 ${headY + 5}" fill="none" stroke="#3e8e4f" stroke-width="3"/>
    ${petalRing(28, headY, flower.petals, 9, 6)}
    <circle cx="28" cy="${headY}" r="5" fill="${flower.hybrid ? '#f2b01e' : '#ffd94d'}" stroke="#e08a1e"/>
    ${flower.hybrid ? `<text x="28" y="${headY + 3.5}" text-anchor="middle" font-size="8" font-weight="800" fill="#7a4a00">★</text>` : ''}
  </svg>`;
}

export { GARDEN_SLOTS };
