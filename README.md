# Crystal Arrow Escape v1.2

## Overview
Crystal Arrow Escape is a short mobile-browser casual puzzle game using current top-ranking casual puzzle UX: one-second comprehension, tap-only input, strong visual feedback, short stages, clear rewards, and infinite level progression.

v1.2 keeps the v1.1 infinite generator and adds two product/UX upgrades:

- The top-left pause icon now opens a real pause menu instead of ending the run.
- Coins now have early utility through Hint / Undo / Shuffle costs, plus a Coin Shop placeholder for future skins, boosters, and ad rewards.

## How to Play
Tap a crystal arrow block. If nothing blocks its arrow direction, it escapes off the board and disappears. If another block is in the way, it shakes lightly. Clear every block to finish the level.

## Controls
- Tap crystal blocks to move them.
- `Pause` opens Resume / Restart Level / Quit to Title.
- `UNDO` restores the previous successful move.
- `HINT` highlights one currently escapable block.
- `SHUFFLE` generates a new solvable pattern for the current level.
- Coin pill `+` opens the Coin Shop placeholder.

## Coin Utility
- Level 1〜3 tutorial: Undo / Hint / Shuffle are free.
- Level 4+: Undo is free once per level, then 10 coins.
- Level 4+: Hint costs 25 coins.
- Level 4+: Shuffle costs 50 coins.
- If coins are insufficient, the game shows a lightweight `Need X coins` toast.
- Clear reward: `Clear +30`, `Perfect +20`, and `Combo +5〜15`.

## Infinite Level Logic
- Level 1〜3: fixed tutorial levels.
- Level 4+: generated from a deterministic seed based on level number and shuffle count.
- Generation method: reverse-solvable construction.
- Validation: every generated level is checked with an internal solver before use.
- Difficulty progression: Easy → Normal → Hard → Expert → Master.
- Local persistence: best reached level is stored with `localStorage` when available.

## Files
- `index.html` — app structure
- `style.css` — mobile-first UI, layout, animations, modal styling
- `script.js` — game logic, infinite generator, solver, transitions, pause, coin utility
- `screenshots/` — QA screenshots at 375px, 390px, and 430px
- `release_manifest.json` — release metadata and QA result
- `RELEASE_HANDOFF.md` — handoff summary for Step 6

## Run Locally
Open `index.html` in a browser, or run a local static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## QA Notes
Checked at 375px, 390px, and 430px widths. Key screens captured: start, play_initial, play_mid, play_success, result, pause_menu, and coin_shop. A scripted generator check confirmed Level 4〜300 all return solvable patterns. Interaction smoke checks confirmed Level 4 coin gating, pause Resume / Restart / Quit behavior, and tutorial free tool labels. The implementation uses CSS-rendered UI and blocks, so there are no transparent PNG matte/fringe risks in gameplay assets.
