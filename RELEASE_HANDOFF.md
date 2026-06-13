# RELEASE HANDOFF

## Project
SunGames v2

## Game
Crystal Arrow Escape v1.2

## Summary
v1.2 upgrades the infinite Crystal Arrow Escape browser casual MVP with a proper pause flow and coin utility. The top-left pause button now opens a modal with Resume / Restart Level / Quit to Title. Coins now matter through tool costs after the tutorial, while the first 3 levels remain frictionless.

## How to Play
Tap a crystal arrow block. If the path in its arrow direction is clear, the block exits the board. If another block blocks the path, the tile shakes. Clear every tile to advance.

## Implemented Features
- Start screen
- Play screen
- Fixed tutorial Level 1〜3
- Infinite generated Level 4+
- Seeded solvable puzzle generator
- Internal solver validation
- Difficulty progression: Easy / Normal / Hard / Expert / Master
- Tap success / blocked feedback
- Combo badge
- Coin rewards
- Clear screen
- Run summary / result screen
- Proper pause modal: Resume / Restart Level / Quit to Title
- Undo functional restoration
- Hint functional highlight
- Shuffle functional level reroll
- Tool coin costs after tutorial
- Not-enough-coins toast
- Coin Shop placeholder modal
- Best level persistence via localStorage when available
- 375px / 390px / 430px screenshots

## Files
- `index.html`
- `style.css`
- `script.js`
- `README.md`
- `RELEASE_HANDOFF.md`
- `release_manifest.json`
- `screenshots/`

## Local Check
Open `index.html` directly, or run:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## QA Result
PASS

## Checked Widths
375px / 390px / 430px

## Checked Screens
start_screen / play_initial / play_mid / play_success / result_screen / pause_menu / coin_shop

## Generator QA
A scripted browser/Node evaluation generated and solved Level 4〜300. Result: 0 unsolvable levels detected.

## Interaction QA
PASS:
- Level 4 Hint with 0 coins shows `Need 25 coins`.
- Pause opens modal instead of ending the run.
- Resume closes pause modal and returns to play.
- Restart Level preserves current level number and restarts the board.
- Quit to Title returns to the start screen.
- Tutorial levels display free tools.

## Known Limitations
- No sound or haptics yet.
- No real ad SDK.
- No analytics instrumentation.
- Coin Shop is a UI placeholder only.
- Difficulty quality is controlled by scoring, but manual level curation would still produce better handcrafted “hero levels.”

## Release Notes
This version is suitable as a reusable Arrow Escape template for retention, coin-economy, and theme-skin experiments. Next recommended step is to add Daily Challenge, effects/sound, analytics hooks, and a first real skin unlock loop.

## NEXT_HANDOFF
Step 6 should verify actual mobile browser feel on iPhone Safari and Android Chrome, then decide whether to proceed to Daily Challenge / analytics / skin economy.
