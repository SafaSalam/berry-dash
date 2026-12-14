# Berry Dash 🍓

A cute pixel-art endless runner. Help Berry, a round pink dino, hop over candy
mushrooms and flowering cacti in the pastel **Strawberry Milk** world.

## How to play

| Action | Keys |
| --- | --- |
| Hop | Space, ↑ or W, or tap / click the screen |
| Higher hop | Hold the hop key a little longer |
| Duck / drop faster | ↓ or S, or swipe down |
| Pause | P (the game also pauses when you switch tabs) |
| Mute | M, or the speaker button |
| Sticker album | A, or the button on the title screen |

Berry has three hearts. Bumping into something costs one heart and makes her
blink for a moment. The run speeds up as you go, and a little chime plays every
100 points. Your best score is saved in the browser.

Sticker cards float by now and then: hop to grab them. There are 12 to
collect (common, rare and legendary), and your album is saved in the browser.

## Run it locally

The game is plain HTML, CSS and JavaScript modules, so there is no build step.
Serve the folder with any static server, for example:

```bash
npm start
```

Then open http://localhost:5173.

## Tests

The game logic is kept free of the DOM so it can be tested with Node's built-in
test runner (Node 20 or newer):

```bash
npm test
```

## Project layout

- `src/game.js`: game state, physics, obstacles, collision and scoring
- `src/sprites.js`: pixel maps and colour palettes
- `src/scenery.js`: parallax and hill helpers
- `src/render.js`: draws everything onto the 200×100 canvas
- `src/sound.js`: Web Audio blips
- `src/storage.js`: high score saving
- `src/main.js`: game loop, input and HUD
