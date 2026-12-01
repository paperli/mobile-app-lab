/* A presentational player profile. Activity is seeded demo data, never account data. */
(() => {
  'use strict';

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[character]));
  const FALLBACK_GAMES = [
    {id:'jeopardy',name:'Jeopardy!',meta:'Trivia',tile:'assets/tile-jeopardy.webp'},
    {id:'song-quiz',name:'Song Quiz',meta:'Music',tile:'assets/tile-song-quiz.webp'},
    {id:'wheel-of-fortune',name:'Wheel of Fortune',meta:'Word games',tile:'assets/tile-wheel-of-fortune.webp'},
    {id:'bingo',name:'Bingo',meta:'Party',tile:'assets/bingo/tile.webp'},
    {id:'guess-the-emoji',name:'Guess the Emoji',meta:'Party',tile:'assets/tile-guess-the-emoji.webp'},
    {id:'sketchy-af',name:'Sketchy AF',meta:'Drawing',tile:'assets/tile-sketchy-af.webp'},
    {id:'wits-end',name:'Wit’s End',meta:'Trivia',tile:'assets/tile-wits-end.webp'},
    {id:'spot-on',name:'Spot On',meta:'Geography',tile:'assets/tile-spot-on.webp'},
    {id:'bffs',name:'BFF',meta:'Party',tile:'assets/tile-bffs.webp'},
    {id:'weekend-pool',name:'Weekend Pool',meta:'Sports',tile:'assets/tile-weekend-pool.webp'},
    {id:'the-price-is-right',name:'The Price Is Right',meta:'Game shows',tile:'assets/tile-the-price-is-right.webp'}
  ];
  const fallbackById = new Map(FALLBACK_GAMES.map(game => [game.id,game]));
  const closeIcon = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>';
  const editIcon = '<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.8 3.4 3.8 3.8M3.5 16.5l4.7-.9L17 6.8a1.6 1.6 0 0 0 0-2.3L15.5 3a1.6 1.6 0 0 0-2.3 0l-8.8 8.8-.9 4.7Z"/></svg>';

  function seedFor(value) {
    let seed = 2166136261;
    for (const character of String(value)) seed = Math.imul(seed ^ character.charCodeAt(0),16777619);
    return seed >>> 0;
  }
  function shuffled(items,seed) {
    const output = items.slice();
    let value = seed || 1;
    for (let index = output.length - 1; index > 0; index--) {
      value ^= value << 13;
      value ^= value >>> 17;
      value ^= value << 5;
      const next = (value >>> 0) % (index + 1);
      [output[index],output[next]] = [output[next],output[index]];
    }
    return output;
  }
  function label(value,fallback='') {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (value && typeof value === 'object') return label(value.name || value.label,fallback);
    return fallback;
  }
  function imageURL(value,fallback) {
    const path = typeof value === 'string' ? value.trim() : '';
    return /^(?:\.?\/?assets\/|https?:\/\/)/i.test(path) ? path : fallback;
  }
  function availableGames(games) {
    const output = new Map();
    for (const game of Array.isArray(games) ? games : []) {
      if (!game || typeof game.id !== 'string') continue;
      const fallback = fallbackById.get(game.id);
      const tile = imageURL(game.tile || game.art?.tile,fallback?.tile);
      if (!tile) continue;
      output.set(game.id,{
        id:game.id,
        name:label(game.name || game.title,fallback?.name || 'Weekend game'),
        meta:label(game.meta || game.genre,fallback?.meta || 'Party').split('·')[0].trim(),
        tile
      });
    }
    for (const game of FALLBACK_GAMES) if (!output.has(game.id)) output.set(game.id,game);
    return [...output.values()];
  }

  function markup({player={},portraitHTML='',avatar={},games=[],isCurrent=false}={}) {
    const playerId = label(player.id,'player');
    const playerName = label(player.name,'Player');
    const seed = seedFor(playerId);
    const library = shuffled(availableGames(games),seed);
    const favorites = library.slice(0,3);
    const recent = library.slice(3,6);
    const totalPlays = 28 + seed % 89;
    const wins = 4 + Math.floor(totalPlays * (.22 + (seed % 17) / 100));
    const nights = 6 + (seed >>> 9) % 23;
    const characterName = label(avatar.name,'Weekend character');
    const characterGame = label(avatar.game || avatar.group,'Weekend');
    const favoriteGenres = [...new Set(library.map(game=>game.meta))];
    const tags = [favoriteGenres[0] + ' regular',favoriteGenres[1] + ' fan','One more round'];
    const playShares = [.39,.27,.18];
    const times = ['2 hours ago','Yesterday','3 days ago'];

    const mostPlayed = favorites.map((game,index) => `<li class="pp-game-card"><img src="${escapeHTML(game.tile)}" alt="${escapeHTML(game.name)} game artwork" width="800" height="450"><div class="pp-game-copy"><h4>${escapeHTML(game.name)}</h4><p>${Math.max(2,Math.floor(totalPlays * playShares[index]))} plays</p></div></li>`).join('');
    const recentlyPlayed = recent.map((game,index) => {
      const rounds = 2 + ((seed >>> (index * 5)) % 5);
      return `<li class="pp-recent-row"><img src="${escapeHTML(game.tile)}" alt="${escapeHTML(game.name)} game artwork" width="800" height="450"><div class="pp-recent-copy"><h4>${escapeHTML(game.name)}</h4><p>${escapeHTML(game.meta)} <span aria-hidden="true">·</span> ${rounds} rounds played</p></div><span class="pp-play-time">${times[index]}</span></li>`;
    }).join('');

    // portraitHTML is markup from the application's trusted portrait renderer.
    // Every player, character, game label, attribute, and URL is escaped separately.
    return `<div class="modal-body pp-body">
      <div class="pp-top"><span class="pp-demo-label">Demo profile</span><button class="icon-button pp-close" data-action="close-modal" aria-label="Close player profile">${closeIcon}</button></div>
      <header class="pp-identity"><div class="pp-avatar">${portraitHTML}</div><div class="pp-person"><h2 id="modal-title">${escapeHTML(playerName)}</h2><p class="pp-character">${escapeHTML(characterName)} <span aria-hidden="true">·</span> ${escapeHTML(characterGame)}</p>${isCurrent?`<button class="pp-edit-button" data-profile-edit="${escapeHTML(playerId)}">${editIcon}Edit profile</button>`:''}</div></header>
      <dl class="pp-stats" aria-label="Sample player statistics"><div><dt>Games played</dt><dd>${totalPlays}</dd></div><div><dt>Wins</dt><dd>${wins}</dd></div><div><dt>Party nights</dt><dd>${nights}</dd></div></dl>
      <section class="pp-section" aria-labelledby="pp-most-played"><div class="pp-section-heading"><h3 id="pp-most-played">Most played</h3><span>Room favorites</span></div><ul class="pp-favorite-games">${mostPlayed}</ul></section>
      <section class="pp-section" aria-labelledby="pp-recently-played"><div class="pp-section-heading"><h3 id="pp-recently-played">Recently played</h3></div><ul class="pp-recent-games">${recentlyPlayed}</ul></section>
      <footer class="pp-footer"><ul class="pp-tags" aria-label="Sample player interests">${tags.map(tag=>`<li>${escapeHTML(tag)}</li>`).join('')}</ul><p>Sample activity for this prototype.</p></footer>
    </div>`;
  }

  window.PartyPlayerProfile = Object.freeze({markup});
})();
