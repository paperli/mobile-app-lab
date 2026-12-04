# Party game voting

This desktop hub forks the party-presence layout and shares its Weekend top bar, portraits, and game artwork.

```sh
npm run dev:party-voting
```

Open `http://localhost:4183/party-voting/` to see Ken, Mia, Jules, and Alex in a four-view grid. Each panel has its own **Desktop** and **Phone** switches and a link to open that player on a full page. To try it on other devices on your network, replace `localhost` with your computer’s LAN address and open a different player link on each device. Views with the same `room` query parameter share votes. Use a different room name for an independent party.

Each player starts with their own badge and an Invite circle. Select the circle to invite a player, then switch to the invited player’s view to accept from their badge menu. The party and mic control appear after someone accepts. **Leave Party** keeps that player on the current hub or game screen. The last member keeps the party and can still use the Invite circle.

After joining a party, select a game tile or the hero artwork to place your chip. Select it again to retrieve the chip, or select a different game to move it. The first vote starts a ten-second countdown. If everyone retrieves their chip, the countdown clears. The game with the most chips launches at expiry or as soon as every member has voted. Ties go to the earliest vote still on the board.

Off-screen votes show the game's artwork and voter badges in a tooltip pointed toward the tile. Hover a badge to see the player name, or select the tooltip to scroll to the game. The leading game shows the countdown in its off-screen tooltip or just outside the tile when it is in view. The selected game opens a launch preview with **Back to hub**, which returns the party together while they’re still playing as a party.

On desktop, hover or keyboard-focus a tile for 250 ms to see its muted preview inside the artwork. The clips load on demand and stop when you move away. The nine gameplay teasers and the Weekend Pool tile animation come from the supplied game preview exports. The Price Is Right uses the game's Plinko tutorial clip. Cerebral Combat uses its tile artwork.

The local preview server synchronizes across browsers and devices. The static Pages target at `/party-voting/` synchronizes tabs on the same browser and origin.
