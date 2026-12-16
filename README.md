# Infinite Clash

A free, browser-based Justice League card game against an AI opponent. Use arithmetic to combine characters into stronger Boss cards.

## Run locally

From this directory, run `python3 -m http.server 8000` and open `http://localhost:8000` in your browser. A phone needs the served page in its browser, not a file preview. This repository does not bundle any external runtime dependencies.

## 0.12.4 development checkpoint

- Approved baseline: [v0.11 Mobile, Watchtower arena](https://github.com/nmazz805-bit/Infinite-Clash/blob/ede2e5b37d48e1c95c635917c8516b48a8af01ca/index.html).
- During Build, tap or click Fernus on your battlefield and choose Activate Pyroclasm in his card preview. The ability is usable once per turn if there is a valid enemy target. Phased-out units cannot attack, block, or deal combat damage until they return.
- Both sides open with four cards. The opening round has no additional draw; each side draws exactly one card at the beginning of each later round.
- Cards in hand show cropped hero artwork, energy, ATK/DEF or card type, and card name. The existing tap preview is unchanged and keeps rules in readable text outside the image.
- Wide desktop shows an arced hand with overlapping cards. Hover or keyboard-focus a card to raise and enlarge it without moving its click target. On touch and narrow screens, swipe and tap to see a larger preview before playing.
- `index.html` is the entry point. Layout is in `game.css`, match logic and interactions are in `game.js`, and the seven original portraits are in `assets/cards/`. Edit the relevant file rather than importing the entire game into chat.
- Before merging a UI change, check a served page at phone portrait and landscape, narrow mouse, and wide desktop sizes. Verify card inspection, playing a card, advancing a phase, and a Merge Summon. Real iPhone Safari should be checked separately.

## Browser smoke test

Run `npm install --no-save --no-package-lock playwright`, then `npx playwright install chromium` and `node smoke.cjs`. Set `CHROMIUM_PATH` if using an existing compatible Chromium executable.
