# Any Minute Now

A silly party game for waiting. Everyone guesses how many minutes until something happens. An angry chaser flattens each guess as its time runs out. When it finally happens, the closest guess wins and the worst one does a dare.

**Play it: [loiyhabhab.com/any-minute-now](https://loiyhabhab.com/any-minute-now/)**

- **Up to eight players** on one phone or computer, with open or secret guesses
- **Six worlds and six chasers**, in any combination
- **Your own** names, costumes, waits and dares
- **Toys** for passing the time: a banana, a pie, a horn and a toot
- **Installs as an app** from the browser and works offline after that

There is no server. Names, results and settings stay in the browser's local storage.

## Run it

```bash
npm start        # local server
npm install
npx playwright install chromium
npm test         # plays the game in a real browser
```

There is no build step and the game uses no libraries. Playwright is only for the tests. Pushes to `main` are tested and deployed to GitHub Pages.

## How it fits together

| File | What it holds |
| --- | --- |
| `js/art.js` | Drawing helpers |
| `js/chasers.js` | The six chasers |
| `js/props.js` | Players, hats, toys and visitors |
| `js/worlds.js` | The six worlds |
| `js/words.js` | Jokes, waits and dares |
| `js/sound.js` | Sound effects, made with Web Audio |
| `js/game.js` | Rules, screens and saving |
| `sw.js` | Offline play |

When a file changes, raise the number in `CACHE` in `sw.js` so installed copies update.
