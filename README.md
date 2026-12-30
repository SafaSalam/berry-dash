# Berry Dash 🍓

[![Play](https://img.shields.io/badge/Play-2EA44F)](https://mochi-run-amber.vercel.app)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![HTML Canvas](https://img.shields.io/badge/HTML%20Canvas-E34F26?logo=html5&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)

A cute pixel-art endless runner. Help Berry, a round pink dino, hop over candy
mushrooms and flowering cacti in the pastel **Strawberry Milk** world.

![Berry running towards a candy mushroom and a row of coins](docs/screenshots/run.png)

| Title screen | Skin shop |
| --- | --- |
| ![Title screen](docs/screenshots/title.png) | ![Skin shop](docs/screenshots/skins.png) |

## How to play

| Action | Keys |
| --- | --- |
| Hop | Space, ↑ or W, or tap / click the screen |
| Higher hop | Hold the hop key a little longer |
| Duck / drop faster | ↓ or S, or swipe down |
| Pause | P (the game also pauses when you switch tabs) |
| Mute | M, or the speaker button |
| Sticker album | A, or the button on the title screen |
| Leaderboard | L |
| Skin shop | K |
| Race friends | R (on the hosted link) |
| Change your name | N |

Berry has three hearts. Bumping into something costs one heart and makes her
blink for a moment. The run speeds up as you go, and a little chime plays every
100 points. Your best score is saved in the browser.

Before your first run the game asks for your name. On the hosted link the
leaderboard is shared by everyone playing from it (each player keeps their best
run; people need Contributor access to post). Run locally, it keeps the best runs
on your device.

Power-ups float in bubbles: **Shield** blocks one hit, **Magnet** pulls coins in,
**x2 points** doubles your score, and **Double hop** lets you hop again in mid-air.
Clear obstacles in a row to raise your multiplier up to x5; bees appear later, so
duck under them.

Sticker cards float by now and then: hop to grab them. There are 12 to
collect (common, rare and legendary), and your album is saved in the browser.

### Getting harder

Every 1600 px (about 400 points) a **LEVEL** banner pops up. The top speed is
higher and gaps get tighter each level, and new obstacles join in: low bees
from level 2 (no ducking under those), bouncing jellies from level 3 (run under
them at the top of a bounce) and triple cacti from level 4.

### Day and night

The sky turns over as you run: the sun sets behind the hills, a crescent moon
rises, stars come out and shooting stars streak by, then dawn comes back.

### Skins

Coins from every run go into your wallet. Spend them in the skin shop on
Sprout, Bun, Twinkle or Mint; the Golden skin unlocks with the Golden Berry
sticker.

### Playing with friends (hosted link)

- **Shared leaderboard**: updates live while it's open. After each run the game
  says whether your score was saved; a score that couldn't be sent is sent on
  your next visit.
- **Your progress follows you**: coins, skins, stickers and best score are
  saved privately under your account, so they're there on your other devices.
- **Ghosts**: everyone with the game open shows up as a see-through, named Berry
  while they play.
- **Races**: open *Race friends*, say you're in, and anyone who's in can start.
  Everyone gets a 3-2-1 countdown at the same moment and the same course, with
  live standings and your place at the end.

Posting scores and racing need Contributor access to the link (or higher).
People with view-only access can see the leaderboard but not post.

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

- `src/game.js`: game state, fixed-step physics, levels, obstacles, collision and scoring
- `src/rng.js`: seeded random numbers, so a race seed gives everyone the same course
- `src/fx.js`: particles and screen shake
- `src/sprites.js`: pixel maps and colour palettes
- `src/scenery.js`: parallax, hills and day/night helpers
- `src/render.js`: draws everything at screen resolution (100 logical pixels tall)
- `src/skins.js`, `src/skins-ui.js`: skins, wallet and the shop
- `src/profile.js`: progress saved per player on the hosted link
- `src/race.js`, `src/multiplayer.js`: race rules and the shared room
- `src/sound.js`: Web Audio blips
- `src/storage.js`: high score saving
- `src/cards.js`, `src/album-ui.js`: sticker cards and the album
- `src/leaderboard.js`, `src/board-backend.js`: names, ranking, shared or local leaderboard
- `src/main.js`: game loop, input and HUD
