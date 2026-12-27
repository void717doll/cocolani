# cocolani island

walk through 48 rooms, dress a character, furnish a home and play 21 canvas games. the browser client uses pixijs and typescript. all game logic runs locally without flash or an emulator.

## run

use node 22.24 and npm from this directory.

```sh
npm ci
npm run dev
```

open the local url printed by vite. the game begins in jungle centre. open a second browser profile on the same localhost address to test guest movement and chat. local saves are shared by tabs in the same browser profile.

## controls

- click the ground to walk. use the left and right arrows to scroll wide rooms. hover over a doorway to see its destination.
- use the map for travel. on tutorial island, collect the paddle, plank, leaf and vine, then click the raft.
- click characters to talk. the yellow star opens activities, the arcade and the english or arabic dialogue selector. the horn toggles room audio.
- use the profile button to change characters. click the coin purse to shop and the bag to equip items. select decor in the bag and click a spot on the floor at home.
- collect gems or win arcade rounds to earn coins. scores, outfits, purchases and furniture are saved in this browser.
- type in the bottom bar and press enter to speak. room chat is ephemeral. home interiors are private.

## build and test

```sh
npm test
npm run build
npm run preview
```

serve only `dist/` at the site root for static single-player hosting. the guest relay runs on localhost with the development and preview servers. it has no accounts or persistent messages.

## scope

the client uses static artwork and dialogue exported from the supplied archive. `public/sheets/` contains the transparent png sprite sheets and their pixijs json frame data. room masks use 255 for walls, 0 for open ground and intermediate values for exits.

the arcade adapts the 19 standalone games plus pass-and-play backgammon and a battle against the computer. levels, rules, scoring, prices and some quest branches differ from the original. room scenery uses still frames. the original account, trading, payment, moderation and multiplayer battle services are outside this build.

the legacy archive is separate. it is not required to install, build or play. do not serve the repository root.
