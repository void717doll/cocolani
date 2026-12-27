# cocolani island

html5 port built with pixijs and typescript. runs locally with node.js 22.24 and npm.

## run

```sh
npm ci
npm run dev
```

open the address printed by vite. use `/register` to create a character, `/login` to sign in or `/guest` to play without an account. use separate browser profiles to test multiplayer.

click to walk. press h to highlight interactive objects. in battle, move with a/d or the arrow keys, select a weapon and click to throw.

## local data

accounts and saves live in `~/.local/share/cocolani/accounts.sqlite`. set `COCOLANI_DB` to change the path. guest saves and medals use browser storage.

to give an existing player access to `/admin`, replace `mara` with their username and run

```sh
node --experimental-strip-types admin.mjs promote mara "testing"
```

use `demote` to remove access. reload the game after changing roles.

## test and build

```sh
npm test
npm run build
npm run preview
```

`dist/` supports guest play on a static host. accounts and multiplayer need the local server. it trusts client scores, so keep it on localhost.

battle uses estimated terrain and practice stats. medal thresholds are local defaults.
