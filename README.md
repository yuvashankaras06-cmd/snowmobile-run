# Snowmobile Run

A responsive Canvas snowmobile game built with browser-native HTML, CSS, and JavaScript modules. Level 1's Snow Forest course teaches traction and steering through two progressively harder static-obstacle steps. Completing it unlocks Level 2's Frozen Lake, with low-grip ice and paired moving hazards. Both levels track distance and have finish lines. It has no install step or third-party runtime dependencies.

## Run in Chrome

The game uses JavaScript modules, so open it through a local web server rather than directly as a `file://` page.

1. Open PowerShell in this folder.
2. Run `py -m http.server 8000` (or `python -m http.server 8000`).
3. Open `http://localhost:8000` in Chrome.
4. Choose **Start your run** from the arctic main menu. A three-second start countdown leads into the race. Steer with **← / →** or **A / D**, accelerate with **↑ / W**, brake with **↓ / S**, and pause or resume with **P / Escape**. Touch controls appear on small screens. Follow the on-trail tutorial, watch the traction meter, race timer, coin bonus and progress bar, and reach the finish line. Collect coins for bonus points. Complete Level 1 to unlock Frozen Lake.

The game creates its original, energetic arctic soundtrack and sound effects with the browser's Web Audio API after your first interaction. Engine pitch and volume respond to speed and throttle; acceleration, braking, countdown, coin/reward, collision, game-over and victory cues are distinct. Use the speaker button to mute everything, or open **Settings** to toggle music and effects and adjust their volumes independently. A dynamics compressor helps keep the synthesized mix clear and balanced. The pause screen lets you resume or restart the current level, open the controls and settings, or return to the main menu. Finishes and collisions have separate result screens with replay, menu, and next-level actions where applicable.

To open Level 2 directly for testing, use `http://localhost:8000/?level=2`.

## Project structure

- `index.html` — arctic main menu, game HUD, and accessible information dialogs.
- `style.css` — responsive layout, menu, dialogs, and touch-friendly controls.
- `js/main.js` — browser entry point, menu actions, preferences, and UI wiring.
- `js/game.js` — game state, animation loop, course progress, scoring, and collisions.
- `js/audio.js` — synthesized soundtrack, responsive engine, driving cues, pickup/reward and result sounds, and audio volume controls.
- `js/level-one.js` — fixed two-step Snow Forest obstacle, traction, and coin layout.
- `js/level-two.js` — Frozen Lake hazard pairs, movement patterns, icy surfaces, and coin layout.
- `js/obstacle-shapes.js` — shared obstacle collision polygons.
- `js/player.js` — player movement and bounds.
- `js/input.js` — keyboard and pointer input.
- `js/renderer.js` — responsive high-DPI canvas and scene drawing.

The best distance and your top five runs are saved in browser local storage. The main menu includes local leaderboard, reduced-motion, touch-control, and quit options.
