# cocolani island

a native pixijs and typescript port with 48 rooms, 21 arcade games and english and arabic controls. the original archive is separate. never serve the repository root.

## run locally

use node 22.24 and npm.

```sh
npm ci
npm run dev
```

open the local address printed by vite. use /register to make a local account, /login to sign in, /account to change the password, /game to play or /guest to play without signing in. choose a new password for this server. sessions last seven days. opening the same account in a second tab disconnects the first.

- choose a character on first entry. start on tutorial island or go to the village. open the portrait for the menu and login links.
- use the portrait to choose a character, read the quest journal or browse the artwork. the star opens all games and the language switch.
- click to walk. use the arrow keys to scroll. press h or tap the round control beside the room name to highlight objects. tap a character to talk and use the map to travel.
- on tutorial island, take a fish from the hut to the captain, then use the key on the chest. collect the paddle, plank, leaf and vine, then tap the raft.
- use the purse to shop and the bag to equip items or place furniture. collect gems or win games for coins.
- open awards to see medals and use the side arrow for the daily gem challenge. the original server thresholds are unavailable. the 18 games with medal artwork award bronze, silver and gold on the first three wins, saved per player in this browser.
- enter sends room chat. use the buttons beside chat for history and quick phrases. the question mark opens help, scores and settings.
- use the green face to open players and mail. select another player or enter their name. friends, mail, trades, challenges, blocks and reports require accounts. use separate browser profiles to play together on localhost.

## data and administration

accounts, items, furniture, balances, personal bests, mail and moderation records use sqlite. the default file is ~/.local/share/cocolani/accounts.sqlite. set COCOLANI_DB to override it. guest saves, quest journals and settings use browser storage. chat history lasts for the current page. the server accepts scores from the client and is intended for local play.

to grant an existing local player access to the in-game admin button and /admin, run `node --experimental-strip-types admin.mjs promote mara "testing"`. replace mara with the account name. use demote to remove access and reload the game to update the button. role changes are logged.

to enable /admin for one server run, first register a local player, stop the server and restart with the existing account name as shown below.

```sh
COCOLANI_ADMIN=mara npm run dev
```

sign in as that player and open /admin. the dashboard shows live population, reports and moderation history. run `node --experimental-strip-types admin.mjs --help` for offline commands.

## build and test

```sh
npm test
npm run build
npm run preview
```

serve only dist/ at the site root for static guest play. accounts and multiplayer need the local node server from the source package. no flash runtime or legacy server is bundled.

## coverage

public/sheets contains pixijs frames, map previews, interface icons, and game and panel artwork. public/world contains navigation masks. red identifies doors and triggers. green stores walls (255) and walkable ground (0). blue holds the alternate jungle layer or the open temple walls. furniture uses the first orientation of each available collision shape.

the local server implements replacements for the available client requests. historic accounts, external billing and live event services are unavailable. artwork galleries include first-frame exports. some panels, animation, quests, timing, scoring, collision and game rules differ from the original.
