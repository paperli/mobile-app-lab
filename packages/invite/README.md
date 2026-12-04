# Invite-link prototype

A host shares a party or game invite from their phone. A friend opens it in Messages
and joins them on the hub or in the game lobby. A presenter page shows
both devices side by side, driven by one shared store (no server).

```
npm run dev:invite            # https://localhost:5178/invite/
```

| Route | Flow |
|---|---|
| `#` | Landing page: design principles, invite flows, components, hub prototypes. `#flows`, `#components` and `#hubs` open it at that section (shareable) |
| `#fighter` | Cerebral Combat: phone lobby (landscape) → share sheet → Messages → Mac Messages → web join page in Safari (who challenged you, name + Join the fight) → Safari character select (P1 host, P2 friend) → VS |
| `#bingo-phone` | Bingo: phone lobby → share → Messages → friend's iPhone → web join page (name + Join) → App Clip card (Play) → Weekend App Clip → lobby seat 2. The card's “Get the full app” link is a side trip: App Store (Get → Open) → Weekend app → lobby |
| `#hub-party` | Meet up on the hub: phone hub → Invite to Party → Messages → recipient opens the link and joins → both land on Weekend Home → launch Bingo or Cerebral Combat together. Switch the recipient between Desktop and Phone at any step. |
| `#keep-playing` | Start with Maya and Sam in Bingo, play another round, then return to the hub and launch Cerebral Combat with the same party |
| `#top-bar` | The shared top bar's states, live: lobby ✕ (Exit anyway → back to the hub), gameplay ‹, hub logo, mic, big-party stacking (phone, wide and narrow desktop), party menu, and Cerebral Combat's landscape bar |
| `#bingo-desktop` | Bingo: phone lobby → share → Messages → Mac Messages → web join page → desktop Bingo lobby in the browser |

Below 900px wide the stage shows one device at a time and follows the action.

## Design principles

Shown on the home page and in each flow's sidebar (`PRINCIPLES` in `src/App.tsx`).

1. **Sharing just works.** One link carries the whole invite.
   - As a host, I want to send my friends one link from the lobby, so inviting them takes seconds.
   - As an invited friend, I want that link to take care of every setup step, so one tap gets me playing with my friends.
2. **Playing again is a no-brainer.** Once a group is together, it stays together.
   - As a player in a party, I want to pick the next game for our whole group, so we keep playing together.

## Replay and switch games

The invite flows continue into short simulated rounds. The first player in
the game lobby hosts. At the results, they can choose **Play again** to start the
next round or **Back to lobby** to bring both players back to the current game’s
lobby. Other players see the result. On returning, Bingo players ready up again
and Cerebral Combat players can change their fighter before starting.
During a round, the host’s **‹** asks for confirmation before ending the round
and returning the party to the game lobby. From the lobby or the host’s results,
**✕** asks for confirmation before returning the party to the hub.
Choose **Bingo** or **Cerebral Combat** in either hub to launch it on both devices.
The chooser hosts the next game. Bingo resets readiness and Cerebral Combat
opens fighter selection, including on a friend's iPhone in landscape.

The stage owns the game and round clock. Its embedded Party Presence hubs play
the launcher's avatar-to-tile animation and send the launch choice back to the
stage. The browser simulates gameplay and results. No live room is created.

## Bingo lobby: Lobby Party Flow

Bingo follows the Lobby Party Flow spec (claude.ai/artifact/Un6bqKj1BuViTQcuisappH):
Join seats a player; every player except the host then taps **I’m Ready** (a
toggle), and the host's **Start** stays blocked until all of them have. A device that is connected but still
on the name step shows a **Joining** spinner in its seat and blocks the host's
**Start** ("Waiting for 1 player to join"); every joined device has **Sit
Out**, which returns to the name step with the name kept and focused. The player stays in the party. Sending
an invite doesn't hold a seat: there's no Invited state, and the slot stays **Open** until the friend connects. If the host
leaves, the crown passes to the next joined player. Every Bingo screen has the same 56px top bar of 40px circle buttons (phone and
desktop): on the left **✕** in the lobby (asks “Exit the game for everyone?”; **Exit anyway** ends
the game on every device: a dark “back to the hub” screen with clay icons, *You ended
the game* / *Maya ended the game*, then everyone lands on the real Weekend hub together: the party-presence hub, embedded with
`?embed=desk|phone&party=…`, desktop hub on a Mac and phone hub on an iPhone), **‹** during gameplay, or
the Weekend logo on the hub; on the right a headset **mic** toggle (on / muted; while on, a canary-yellow ring is driven by the mic's input volume, not a canned animation: it grows as you speak louder and rests when you're quiet. With no real microphone in the prototype, the level is simulated;
desktop shows the ⌘⇧M shortcut on hover) and the party's stacked circles, which
open a menu listing every player, then **Invite to Party**, **Edit Profile**,
**Get Support** and, while you are in a party, **Leave Party**. The circles run in one direction: you rightmost and fully shown,
everyone else tucked leftwards in join order. A bar 720px or wider spreads up to 6
circles; a narrower one stacks up to 4; the rest fold into a +N chip. **Invite to Party** is in the menu. A dashed invite circle sits next to your badge when the bar shows one player. Desktop also shows it for parties with room. Each bar is a CSS size container, so this
follows the bar's width, not the window's. The bar is a Weekend-midnight (`#0a0322`) strip and the game
stacks below it, so no game content sits behind it. Cerebral Combat's character select in the
friend's browser gets the desktop bar (✕ + the Cerebral Combat logo, mic, party, Invite); its landscape
phone lobby gets a 44px see-through version of the bar that floats over the game,
shown or hidden by tapping any empty part of the game (or the tab at the top centre). `#top-bar` shows every state live.

**Party bar modals.** Every party bar here (Bingo and Cerebral Combat, phone and desktop, and the Top bar states page) behaves like the hubs, using modals ported from `sites/party-presence` into `src/party-modals.tsx`. They open inside the device they were pressed on:
- a player's circle (desktop) or menu row opens their **profile**, and yours has **Edit profile**
- **Edit Profile** opens the avatar editor (name plus the 70-character avatar bank; portraits in `public/assets/img/party/portraits/`), and saving updates the circles and the flow's names
- **Invite to Party** opens the iOS share sheet on a phone or a popover on desktop; the host's phone in a flow keeps the flow's own share step
- **Leave Party** confirms before updating that player’s bar in place. Their current game or hub stays open. The remaining player stays in the party, including when they are alone.

Before another player joins, the bar shows your badge and the invite circle. The headset and its shortcut are unavailable. The headset appears when the invitation is accepted. Outside the Messages flow, the invite sheet and popover offer **Simulate invite acceptance**.

**I’m on TV.** Per the per-player screen rule (a phone that scanned the TV's code uses the TV; a device that opened a link, and any desktop browser, uses its own screen; a player can switch), a phone in a game gets a quiet switch in the party menu, under Get Support: **I’m on TV** / **Play on this phone**. It never shows on the hub or on desktop. Flipping it moves the game between the phone (the web game in the Weekend app's web modal) and the TV, where the phone becomes the game's controller, redrawn from each repo's `apps/controller` lobby: Bingo's dealt-in name, blurred card fan, card stepper and invite card (`BingoRemote`), and Cerebral Combat's landscape "YOU'RE IN!" panel with START beside the slanted key art (`CCPhoneLobby`, art `img/cc/lobby-keyart.webp`). The party model lives in
`src/store.ts` (`bingoSeats`, `joinGame`, `leaveParty`, `endGame`).

## Provenance

- **Cerebral Combat** — `foundry-games/crucible-game-knockout-district-street-fighter`.
  Phone lobby from `apps/mobile` (`OnlineRoom.tsx`, `ReadySeats.tsx`, `mobile.css`;
  the phone UI is landscape-only there too). Browser select from the TV
  `apps/display/src/active-genre/SelectScene.tsx`, refit to a Safari window.
  `src/fighters.json` is the 28-fighter `ROSTER` with names, roles, mottos,
  specials and home stages, extracted from `packages/shared/src/knockout`.
  Art: `public/assets/img/cc/` (busts as-is, stand figures and stage panels
  downsized with `cwebp`).
- **Bingo** — `foundry-games/crucible-game-bingo`. The game ships TV + phone
  controller only, so the **mobile and desktop lobbies here are new layouts**
  built from its tokens (stage blue, cream paper, brass buttons, Fredoka + Inter,
  B-I-N-G-O column colours, 10-colour seat palette). Art: `public/assets/img/bingo/`.
- Device chrome and OS screens (share sheet, Messages, Safari, App Store, macOS)
  are drawn in CSS; they are mocks, not screenshots.

The Pages build (`npm run build:pages` at the root) puts this at `/<base>/invite/`.
