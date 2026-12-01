# Party presence exploration

An independent, buildless Site exploring joined-player presence on the Weekend desktop hub. The source is isolated in the `codex/party-presence` worktree branch.

## Preview

```sh
python3 -m http.server 4182 --directory sites/party-presence/dist
```

Open http://localhost:4182. The sidebar is the preferred layout, appears first in the selector, and opens by default with its compact portrait rail. Explicit layout links still work: `?layout=sidebar`, `?layout=line`, and `?layout=bar`. The party line uses feathered radial shading and individual portrait shadows, without a filled pill background behind the cluster or current-player name and has no party title. The header-bar concept places the Weekend logo and player circles in a solid filled bar above the hero artwork.

Open `?layout=sidebar&icons=compare` to compare all six party-title icons together. The **Party icons** button in the exploration header always reopens the comparison. Each preview expands the sidebar and shows the icon at its actual title size. **Disco Sparkle** is the default. **Restore default** returns it, and all six options remain available to preview. Preview choices live only in the current session or the optional `icon=popper|balloons|hat|disco|horn|stars` URL parameter; there is no permanent selection or local storage.

## Bingo launch demo

Choose a joined player in the exploration header and press **Launch Bingo**. The game tile buds from that player's actual avatar as a rounded bubble, with a short liquid neck and a squeeze/rebound on the portrait. It separates and unfolds into the full 16:9 tile on its way to the center of the hub preview frame while the hub dims and a cobalt-blue backlight appears. The centered tile is 360px wide at desktop size. The launch and lobby are absolute layers inside `#hub`, using frame-local coordinates and responsive container sizing. The surrounding Site stays visible and scrollable. On desktop, game shelves scroll inside a bounded hub viewport. It runs two 1.35-second shake-and-settle rounds, then scales up and fades with the backdrop to reveal the Bingo lobby. The full sequence takes about 5 seconds; reduced-motion preferences use a short fade without travel or shake.

The backlight adapts `arcade-tv/src/BacklitPanel.tsx` and `BacklitPanel.module.css` at `d07e9016f3427eb6ea3dbe373b71e96d8d0decb9`: a 64px-blurred diagonal halo, inset 24px beyond the card, and a 6px-blurred 4px rim. Its light/main/deep blues derive from Bingo’s #0055DD. Both layers rotate with the tile; the diffuse halo also gently counter-rotates and breathes during each shake, resting between rounds. The glow travels with the tile from the launching avatar.

The lobby uses the actual Bingo stage/logo assets and carries the party roster and local readiness controls. Prototype-only actor selection, **Relaunch**, **Back to hub** / **Cancel launch**, **Ready everyone** live outside `#hub`; they are not part of the game screen. **Escape** or the external **Cancel launch** button interrupts the launch. Replay, cancellation, and return preserve the hub's party, current-user profile edits, icon choice, and layout. This is a local visual mock; no real game session or WebSocket event is launched.

## Desktop tile behavior

The rows keep this exploration’s game selection while adopting `packages/tv/src/prototype/hub-prod/ProdDesktopHub.tsx` from current repository main (`aa7b010`): a 250ms hover/focus intent, brightened poster without a lift or yellow hover border, the existing 2px yellow keyboard focus ring, and the enlarged Play/Like/sound preview. The preview stays within the hub frame, closes on scrolling/layout/launch, and uses the original player/control pill assets.

## Behavior

- The party line and header bar keep the Weekend logo and players pinned at the top of the hub while its content scrolls. The header compacts after scrolling; hovering or keyboard-focusing a player circle restores its original size. Returning to the top restores the full header.
- Four initial fake players, with two more available through **Add player**. All six default to the actual Are You Smarter contestant avatars; Ken uses Cap Kid.
- Current user pill in the party line and header bar, with separate keyboard targets for the profile portrait and account actions. Click-only **More actions** menu beside the current player in the expanded sidebar. Menus offer Manage Account, Leave Party, and Sign Out.
- Sidebar starts as a portrait-only rail and can expand with the toggle. Every circle opens a player profile while collapsed; expand for account actions; the preference stays with the current exploration session.
- The expanded sidebar’s **Invite a friend** opens a **Bring a friend** modal with short instructions, the room code, and one primary **Share link** button. Sharing uses the native share sheet when supported, with a clipboard fallback and selectable URL when copying is unavailable. Shared invitations use `https://weekend.com/party/<code>`. This prototype presents the intended URL format; the production party route is not provisioned by this Site.
- Other players’ profile sheets are read-only; only the current user has **Edit profile**.
- Party-avatar clicks open player profile sheets with most-played games, recently played games, three statistics, and interests. Activity is clearly labeled as seeded mock data, not real account history.
- **Edit profile** appears only on the current user’s sheet and opens name editing and a shared 70-character bank: Are You Smarter (7 including the host), Poker (10), Pool (12), Knockout District (35), and Mee Studio (6). The bank also has a read-only browser in the page footer. Changes carry across all three layouts, launch attribution, and the Bingo lobby for the current session. **Manage Account** remains available from the account menu.
- Leave Party opens a confirmation dialog with Cancel focused. Cancel or Escape keeps the player in the party; only confirming Leave Party removes them.
- Reversible leave/rejoin, sign-out/sign-in, and reset states. These affect prototype memory only.
- Staggered portrait shine, join entrance, motion toggle, and reduced-motion preference support.
- Keyboard support for layout tabs and account menu, focus-trapped native dialogs, and announcements for joins.

## Assets

Game character portraits and busts were imported from `Volley-Inc/weekend-character-assets` at `f702daf03fa601a82937d25cc3e05ff33f817a51`. Existing 2D game avatars were available, so no new character rendering was needed. `dist/assets/portraits/game-characters.manifest.json` records all 64 original game sources and transformations. Six contestant avatars plus 10 Poker portraits and 35 Knockout busts retain their original bytes. The host and 12 Pool PNGs were converted to WebP with original dimensions; the shared catalog frames these in circular UI without altering their figures.

Mee Studio original Milo plus five new clay portraits generated using the actual `weekend/little-me-mobile-game` pipeline. `dist/assets/portraits/manifest.json` records source revision and generation provenance. The colorful party-title icon was generated with fal.ai Nano Banana 2 and extracted with BiRefNet. `dist/assets/party-icon.provenance.json` records its prompt and generation details. Six additional fal.ai-generated title-icon alternatives live in `dist/assets/party-icons/`, with exact prompts and provenance in its `manifest.json`. Full-resolution masters and a comparison sheet are preserved in `design/party-icons/`. Bingo launch/lobby art comes from the actual `foundry-games/crucible-game-bingo` repository; `dist/assets/bingo/provenance.json` records its source revision and palette. Composed hero artwork, Weekend logo/typefaces, and game tiles were sourced from mobile-app-lab and its live desktop prototype.

## Validation

JavaScript syntax and local asset paths checked. Browser-verified desktop and 390px layouts, both party directions, full six-person party, profile name and character assignment, leave/rejoin, sign-out/sign-in, motion toggle, sidebar collapse/expand, compact account menu, and the six-person compact mobile strip. The six-icon comparison, preview/reset behavior, and normal sizing of other dialogs were also checked at desktop and 390px widths. The Bingo launch was checked from the top-right row and both sidebar sizes, with exact centered tile geometry, named launchers, replay, cancellation, return cleanup, and the desktop/390px lobby. Bounded checks also verified the reduced-motion branch and stale-animation cancellation. No browser console errors observed. Real WebSocket presence and account authentication are outside this exploration.

The final update was browser-verified at desktop and 390px: all five avatar collections and 70 file paths, profile-to-editor flow, character selection/save, six-person line/header layouts, compact-sidebar profile access, menu actions, and shared avatars through the Bingo launch/lobby. The existing desktop tile preview opens through keyboard focus and its Play action launches Bingo inside the hub. All prototype launch/back/relaunch/readiness controls are outside that frame. Other players have no Edit profile action; the current user retains it. The filled header has no overlap with the hero, and the page has no horizontal overflow at 390px. Syntax, escaping, defaults, and state checks passed.

The launcher’s avatar and name appear during the loading transition, then fade out before the lobby. The prototype attribution note outside the frame also hides when the lobby is ready.

The same buildless bundle publishes to GitHub Pages at `https://paperworkstud.io/mobile-app-lab/party-presence/`; the repository workflow copies it into the existing Pages artifact after building the other prototypes.

The Site identity is in `.openai/hosting.json`; preserve it when publishing updates.
