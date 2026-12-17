# Tower Wars Dev

One page that shows every picture and sound in the game, for an artist or an audio designer. See each piece, try your own
file in the browser, then send the file to Baz. Nothing is uploaded.

## Open it

Double-click `index.html`. Nothing to install and no server needed (it works when served too).

The page loads the game's own scripts from `../www/` (the one line in `base.js`) and draws everything with them, so it always
shows what the game really uses. It never loads the online code and never starts the game itself.

## The tabs

Five tabs: Art pack, Game art, Sound, Music, UI. Each tab is one pair of files and nothing else:

| Tab | Script | Stylesheet |
|---|---|---|
| Art pack | `dev-art.js` | `dev-art.css` |
| Game art | `dev-game.js` | `dev-game.css` |
| Sound | `dev-sound.js` | `dev-sound.css` |
| Music | `dev-music.js` | `dev-music.css` |
| UI | `dev-ui.js` | `dev-ui.css` |

The shell is `index.html`, `dev.js` (the `DEV` API, documented at its top) and `dev.css` (the shared look and classes,
listed at its top). `game-scripts.js` lists the game files the page loads, in the game's own order.

## Your sounds

On the Sound tab the card "Your sounds" lets you hear your own files in place of the game's: drop sound files on it (a file named like its
row lands on it, for example `gateFall.wav`) or use a row's "Use your file", then play the row, a whole Meteor or Spark cloud, or
"Play a whole moment". 45 sounds can be replaced. Nothing is uploaded and nothing is saved; a reload clears it.
"Download my sounds" saves `tower-wars-sounds.zip`: each file under the game's name for that sound, with its own extension and
its bytes untouched, plus `sounds.txt` listing what each file replaces. Unzip it and drop the files back on "Your sounds" and
they land on the same rows. The game itself still plays its own sounds.

## Check it

From the repo root: `node tools/check-dev.mjs`. It loads every script without a browser and fails when the game has a sound,
card or sprite the page does not list. It prints `dev: OK` when all is well.

## On the test site

The page reaches the test site only through `tools/publish-test.mjs`, which copies this folder to `/dev` and rewrites
`base.js` to point at the site's game files. It is never part of the Android build (`www/` is the only folder that ships).
