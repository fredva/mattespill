# Mattespill

A browser math game. Grab an answer from the pile in the middle and flick it at the matching problem on the brick wall.
Right answers break the wall; break all of it to win.

Plain HTML, CSS and JavaScript modules. No build step or runtime dependencies.

## Run it

ES modules don't load from `file://`, so serve the folder over http:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Formatting

Run `npm ci` to install Prettier, then use `npm run format` to format the repo
or `npm run format:check` to check formatting without editing files.

## Play on a phone or tablet

With the server running, find your computer's local IP address (on macOS: `ipconfig getifaddr en0`) and open
`http://<that-ip>:8000` on a device on the same Wi-Fi.

### Install on your phone

Open the published HTTPS site. In Safari on iPhone, choose **Share → Add to
Home Screen**, turn on **Open as Web App** if shown, and tap **Add**. In Chrome on
Android, open the menu and choose **Install app** or **Install and create shortcut → Install**.

## Code map

- `src/main.js`: game state, loop, collisions, win/reset, UI wiring
- `src/ring.js`: brick wall geometry and drawing
- `src/tiles.js`: answer tiles, pile layout, motion states
- `src/input.js`: pointer handling and flick velocity
- `src/effects.js`: debris, confetti, screen shake
- `src/audio.js`: Web Audio sound effects
- `src/problems.js`: random problem generation for each operation
- `src/strings.js`: all on-screen text

See `FEATURES.md` for what's planned next.

## Problem sets

Choose **Pluss**, **Minus**, **Divisjon**, or **Blandet** with the buttons. The
game generates one set per mode when the page loads. Switching modes or playing
again reuses that mode's problems. Reload the page for new sets. Change
`NUM_PROBLEMS` in `src/problems.js` to set the number of problems per mode.
