# Infinite Clash

A free, browser-based Justice League card game against an AI opponent. Use arithmetic to combine characters into stronger Boss cards.

## Run locally

From this directory, run `python3 -m http.server 8000` and open `http://localhost:8000` in your browser. A phone needs the served page in its browser, not a file preview. This repository does not bundle any external runtime dependencies.

## 0.12 development checkpoint

- Approved baseline: [v0.11 Mobile, Watchtower arena](https://github.com/nmazz805-bit/Infinite-Clash/blob/ede2e5b37d48e1c95c635917c8516b48a8af01ca/index.html).
- On phones or narrow screens, swipe through your hand and tap any card to read it. Play available cards from the same panel. Wide desktop keeps the fanned hand and hover enlargement.
- `index.html` is the entry point. Layout is in `game.css`, match logic and interactions are in `game.js`, and the seven original portraits are in `assets/cards/`. Edit the relevant file rather than importing the entire game into chat.
- Before merging a UI change, check a served page at phone portrait and landscape, narrow mouse, and wide desktop sizes. Verify card inspection, playing a card, advancing a phase, and a Merge Summon. Real iPhone Safari should be checked separately.

## Browser smoke test

Run `npm install --no-save --no-package-lock playwright`, then `npx playwright install chromium` and `node smoke.cjs`. Set `CHROMIUM_PATH` if using an existing compatible Chromium executable.
