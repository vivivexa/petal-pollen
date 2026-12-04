# petal-pollen

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/vivivexa/petal-pollen/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/vivivexa/petal-pollen/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Petal & Pollen — a word-breeding garden game.** A small, complete word game for desktop Chrome. No install, no network, no build step.

Plant words, grow flowers — then breed them. Every word you plant blooms in the garden: its stem height is its length, and each letter becomes a petal (gold for rare letters, pink for vowels, violet and blue for other consonants). Cross-pollinate two flowers with Bibi the bee's help: the child word must inherit letters from both parents and differ from each, and the hybrid grows taller wearing both parents' colours. Frost tests your shortest bloom every four plantings. Press eight flowers into the album — including two hybrids — before three blooms wilt.

## How to play

- Click rack tiles (or type) to build a word of 3+ letters, then **Plant word**. Every rack hides at least one plantable word; **Hint** reveals one, **Swap rack** burns 4 bag tiles for a fresh rack.
- **Cross-pollinate**: pick two standing flowers (A and B), then build a child word from their combined letters. The inheritance preview colours each letter by the parent it came from. If the parents alone cannot make a child, Bibi gifts extra pollen letters.
- Every 4 plantings, frost wilts your shortest bloom if it stands under height 6 (3 lives). Parents retire to the album when crossed; planting into a full garden presses the oldest bloom.
- Win: album of 8 flowers including 2 hybrids. Lose: 3 wilts, or the pollen bag runs dry.
- Keys: Backspace undo · Enter plant / grow hybrid · Esc clear.

## Run it

```
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests — plain HTML, CSS and ES modules, with all art drawn as inline SVG and all sound generated with WebAudio.

Screenshot states used for the dossier live behind `?shot=cover|howto|cross|win`.
