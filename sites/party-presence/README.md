# Party presence exploration

An independent, buildless Site exploring joined-player presence on the Weekend desktop hub. The source is isolated in the `codex/party-presence` worktree branch.

## Preview

```sh
python3 -m http.server 4182 --directory sites/party-presence/dist
```

Open http://localhost:4182. The sidebar is the preferred layout, appears first in the selector, and opens by default with its compact portrait rail. Explicit layout links still work: `?layout=sidebar`, `?layout=line`, and `?layout=bar`. The party line uses feathered radial shading and individual portrait shadows, without a filled pill background behind the cluster or current-player name and has no party title. The header-bar concept places the Weekend logo and player circles in a solid filled bar above the hero artwork.

Open `?layout=sidebar&icons=compare` to compare all six party-title icons together. The **Party icons** button in the exploration header always reopens the comparison. Each preview expands the sidebar and shows the icon at its actual title size. **Disco Sparkle** is the default. **Restore default** returns it, and all six options remain available to preview. Preview choices live only in the current session or the optional `icon=popper|balloons|hat|disco|horn|stars` URL parameter; there is no permanent selection or local storage.

## The top bar

`?layout=topbar` (**The top bar** tab) puts the Weekend top bar from the invite-link prototype (`packages/invite`, `TopBar` in `src/bingo.tsx`) on this hub, in its hub state. It's 56px tall and see-through: it floats over the hero, with a soft shade behind the logo and behind the controls (like the party line layout), and a midnight fade comes in once the hub scrolls. The Weekend logo sits on the left. With no party, the right side shows your player badge and an invite circle. Joining a party adds a headset **mic** toggle (on, or muted in red) and the other players’ portraits. When it's on, a canary-yellow ring is driven by the mic's input volume, not a canned animation: it grows as you speak louder and rests when you're quiet. There's no real microphone here, so `top-bar.js` simulates the level with a speech-like envelope. Hovering the mic shows the ⌘⇧M / Ctrl+Shift+M shortcut, which works on this layout. Next to it are the party's portraits. On desktop each portrait is its own button: hovering lifts it with a sunshine ring and shows the player's name, and clicking opens that player's profile. Your own portrait (rightmost, with a small ⋯ badge) and the +N chip open a menu; on the phone the whole stack opens it. The menu that lists every player (each row opens that player's profile), then **Invite to Party**, **Edit Profile**, **Get Support** and **Leave Party** (with the usual confirmation). On desktop, a dashed **Invite to Party** circle appears left of the portraits while there is room. On phone it appears whenever your badge is the only one shown. You can also invite from your badge menu. The bar stays pinned to the top of the hub while its shelves scroll. Portraits run in one direction: the current player is rightmost and fully shown, and everyone else tucks leftwards in join order. A bar 720px or wider spreads up to 6 portraits; a narrower bar stacks up to 4, and the rest fold into a +N chip. Each bar is a CSS size container, so this follows the bar's width rather than the window's. It turns icon-only under 560px and hides when the party is full. The portraits keep this hub's portrait shine, and the invite prototype's bar now uses the same shine. The bar lives in `top-bar.js` and `top-bar.css`.

## Invite

Every hub invite (the sidebar's Invite to Party and the party menu's Invite to Party) uses the same share content as the game invite in the invite-link prototype: a link preview card with the `weekend.com/party/<code>` link, and the share targets. It opens where you pressed it, in `invite-share.js` / `invite-share.css`:

- **Desktop:** a popover anchored under the button, with Copy link, Messages, Mail and More (native share), and the room code as a fallback.
- **Phone:** the iOS share sheet slides up inside the phone, with suggested people, apps, Copy Link and the room code.

Escape, the ✕, or a press outside closes either one. Messages, Mail and the people are mocks that show a toast. Copy uses the clipboard, with the selectable-link fallback. Selecting **Simulate invite acceptance** adds a player and starts the party.

## Embed mode

`?embed=desk` shows only the desktop hub and `?embed=phone` only the phone hub, filling the window with none of the exploration chrome (`embed.css`). `?party=Maya,Sam` seats that party, and the first name is you. Set `partyActive=0` to preview the badge and invite circle outside a party, or `partyActive=1` to keep a solo party active with voice controls. The invite-link prototype uses this when a game ends and everyone lands back on the hub.

The invite stage embeds the hub with `managed=1`. Bingo and Cerebral Combat appear together in that view. A player's selection launches the game from their portrait on every device, then the invite stage opens the shared lobby. The standalone hubs keep their local Bingo launch demo.

## Two endpoints

The desktop hub and the phone hub have their own addresses:

- **Desktop hub:** `index.html` (Pages: `/party-presence/`), with `?layout=…`.
- **Phone hub:** `phone.html` (Pages: `/party-presence/phone.html`). It has no desktop hub, layout tabs or Party icons: just the phone, its Try it controls and the party controls.

`phone.html` is generated from `index.html` by `make-phone-page.py`; it only adds `data-view="phone"` and its own title. Edit `index.html`, then re-run the script. Old `?view=phone` links forward to `phone.html`. The **Desktop hub | Phone hub** switch at the top moves between the two. The phone uses the common iPhone mockup from the invite-link prototype: 414×868, 12px bezel, a 390×844 screen, side buttons and a home indicator. It is zoomed as a whole to fit the window.

## Phone hub

Below the desktop hub, an iPhone mock of the Weekend iOS Home (`Volley-Inc/weekend-games-ios`, `Home/`) wears the same top bar in its phone form. Its parts:

- Status bar, then the 56px top bar with the Weekend logo, your player badge, and an invite circle. The mic and stack appear when you join a party.
- "Play on your TV" with category chips and the two-column game grid.
- The "Don't see your game?" request card.
- The Home / TV / Profile tab bar.

Modals open inside the frame they were pressed in: player profiles, Edit profile, Leave party and game previews sit over the desktop hub frame or the phone's screen, not the whole window (`frameFor()` in `app.js`). Tapping the Bingo tile, or Play on its hover card, launches Bingo yourself with the same launch transition, starting from your own circle (`launchSelf()` in `bingo-launch.js`).

Launching Bingo plays on the phone too (`phone-launch.js` / `phone-launch.css`). It runs in step with the desktop: the tile buds from the launcher's portrait in the phone's top bar, travels to the centre on the cobalt backlight, runs the same two shake-and-settle rounds with the "<name> launched Bingo" caption, then scales up and fades onto the phone Bingo lobby. Back to hub or Escape cancels both. The phone section has its own **Try it on the phone** controls (`phone-controls.js`): the player picker, Launch Bingo, Back to hub and Ready everyone, mirroring the bar above the desktop hub. The phone keeps a real 393×852 screen, so the whole Bingo lobby fits without scrolling, and the device is scaled down as a whole (CSS `zoom`) to fit the visible window, at most about 700px tall on screen. Launching from below the desktop hub never scrolls the page back up. Press **L** anywhere (except while typing or with a dialog open) to launch Bingo, or relaunch it from the lobby; both Launch buttons show the key. Dialogs started from the phone (Leave Party, player profiles, Edit Profile, Manage Account) open inside the phone with their own dimmed scrim, not over the whole page. On the phone, **Invite to Party** is in the party menu and also appears on the bar whenever your badge is the only one shown. In the phone's Bingo lobby (never the hubs or desktop), the party menu also has a quiet **I’m on TV** / **Play on this phone** switch under Get Support: on the TV, the phone shows Bingo's controller (`remoteHTML()` in `bingo-desk.js`, from the game's `apps/controller` lobby). The phone shares the hub's party, so adding a player, profile edits, leaving the party and the mic all show up in both bars.

## Bingo launch demo

Choose a joined player in the **Try it** bar above the hub and press **Launch Bingo** (or **L**). The **‹ All prototypes** button at the top-left goes back to the prototype landing page. The game tile buds from that player's actual avatar as a rounded bubble, with a short liquid neck and a squeeze/rebound on the portrait. It separates and unfolds into the full 16:9 tile on its way to the center of the hub preview frame while the hub dims and a cobalt-blue backlight appears. The centered tile is 360px wide at desktop size. The launch and lobby are absolute layers inside `#hub`, using frame-local coordinates and responsive container sizing. The surrounding Site stays visible and scrollable. On desktop, game shelves scroll inside a bounded hub viewport. It runs two 1.35-second shake-and-settle rounds, then scales up and fades with the backdrop to reveal the Bingo lobby. The full sequence takes about 5 seconds; reduced-motion preferences use a short fade without travel or shake.

The backlight adapts `arcade-tv/src/BacklitPanel.tsx` and `BacklitPanel.module.css` at `d07e9016f3427eb6ea3dbe373b71e96d8d0decb9`: a 64px-blurred diagonal halo, inset 24px beyond the card, and a 6px-blurred 4px rim. Its light/main/deep blues derive from Bingo’s #0055DD. Both layers rotate with the tile; the diffuse halo also gently counter-rotates and breathes during each shake, resting between rounds. The glow travels with the tile from the launching avatar.

The game is the desktop and mobile Bingo lobby from the invite-link prototype (`packages/invite`, `BingoDesktopLobby` / `BingoPhoneLobby`), rebuilt in `bingo-desk.js` / `bingo-desk.css`. It replaces the earlier TV-style lobby. A party game starts on every device at once, so the desktop lobby fills the hub and the phone lobby fills the phone mock. Both share one state: the launcher hosts, and your I'm Ready, Sit Out and card count show on both. Each uses the Weekend game bar, including the invite circle beside your badge when you enter Bingo alone.

**✕ ends the game for everyone.** It asks *Exit the game for everyone? This ends Bingo on every device. The whole party heads back to the hub together.* (**Exit anyway** / **Keep playing**; Escape keeps playing). Confirming shows a dark-out screen on every device: the TV hub's subscription-success treatment, with a 90% black radial scrim and a pop, then a rise of the art, heading and subtitle. It has a grid of six clay icons, *You ended the game* (or *Mia ended the game*, with her portrait) and *Heading back to the hub together…* with a progress bar. After about 2.6s everyone lands on the hub. The icons were generated on fal.ai with the party-icon prompt template (Nano Banana 2, then a BiRefNet cutout). They're in `assets/hub-return/` with `manifest.json`, and the masters and contact sheet are in `design/hub-return/`.

The lobby uses the actual Bingo stage/logo assets. Prototype-only actor selection, **Relaunch**, **Back to hub** / **Cancel launch**, **Ready everyone** live outside `#hub`; they are not part of the game screen. **Escape** or the external **Cancel launch** button interrupts the launch. Replay, cancellation, and return preserve the hub's party, current-user profile edits, icon choice, and layout. This is a local visual mock; no real game session or WebSocket event is launched.

## Desktop tile behavior

The rows keep this exploration’s game selection while adopting `packages/tv/src/prototype/hub-prod/ProdDesktopHub.tsx` from current repository main (`aa7b010`): a 250ms hover/focus intent, brightened poster without a lift or yellow hover border, the existing 2px yellow keyboard focus ring, and the enlarged Play/Like/sound preview. The preview stays within the hub frame, closes on scrolling/layout/launch, and uses the original player/control pill assets.

## Behavior

- The party line and header bar keep the Weekend logo and players pinned at the top of the hub while its content scrolls. The header compacts after scrolling; hovering or keyboard-focusing a player circle restores its original size. Returning to the top restores the full header.
- The hub starts with your badge, an invite circle, and no party. **Add player** simulates invite acceptance. **Remove player** simulates a guest leaving, and the party stays active when only you remain. **Reset party** returns to No party. All six players use Are You Smarter contestant avatars by default, including Cap Kid for Ken.
- Current user pill in the party line and header bar, with separate keyboard targets for the profile portrait and account actions. Click-only **More actions** menu beside the current player in the expanded sidebar. Menus offer Manage Account, Invite to Party, and Sign Out. Leave Party appears when a party is active.
- Sidebar starts as a portrait-only rail and can expand with the toggle. Every circle opens a player profile while collapsed; expand for account actions; the preference stays with the current exploration session.
- The expanded sidebar’s **Invite to Party** opens the same share popover with the room code. Shared invitations use the intended production format, `https://weekend.com/party/<code>`. Use the simulated acceptance to try joining within the prototype.
- Other players’ profile sheets are read-only; only the current user has **Edit profile**.
- Party-avatar clicks open player profile sheets with most-played games, recently played games, three statistics, and interests. Activity is clearly labeled as seeded mock data, not real account history.
- **Edit profile** appears only on the current user’s sheet and opens name editing and a shared 70-character bank: Are You Smarter (7 including the host), Poker (10), Pool (12), Knockout District (35), and Mee Studio (6). The bank also has a read-only browser in the page footer. Changes carry across all three layouts, launch attribution, and the Bingo lobby for the current session. **Manage Account** remains available from the account menu.
- Leave Party opens a confirmation dialog with Cancel focused. Cancel and Escape keep you in the party. Confirming returns to No party with your current profile and hides the mic. Sign-out, sign-in, and reset affect prototype memory only.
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
