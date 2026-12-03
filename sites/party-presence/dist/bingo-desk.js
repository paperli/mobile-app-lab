/* Bingo, in-game: the desktop and mobile lobbies from the invite-link prototype
   (packages/invite, BingoDesktopLobby / BingoPhoneLobby), rebuilt for this
   buildless Site. The desktop lobby fills #hub; the phone lobby fills the phone
   mock, because a party game starts on every player's device at once.

   Both wear the Weekend top bar in its game state: ✕ and the Bingo logo on the
   left, then mic, party and (desktop) Invite from window.PartyTopBar.

   ✕ ends the game for everyone: "Exit the game for everyone?" → Exit anyway → a dark "back to
   the hub" screen with a clay icon grid on every device → everyone lands on the
   hub together. Keeps the PartyBingoLobby API the launch demo already calls
   (show / hide / focus / readyAll). */
(function () {
  'use strict';

  const avatarBank = window.PartyAvatarBank;
  const MAX_SEATS = 10;
  const RETURN_MS = 2600; // how long the "back to the hub" screen stays up
  const COLS = [
    { l: 'B', c: '#E5484D' }, { l: 'I', c: '#FF9F1C' }, { l: 'N', c: '#1B9E5C' }, { l: 'G', c: '#4C6EF5' }, { l: 'O', c: '#9B5DE5' }
  ];
  const ICONS = ['home', 'controller', 'ball', 'trophy'];
  const TILE_COLORS = ['#FFDA0A', '#FF7A8A', '#2EC4B6', '#A78BFA'];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (body, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const ICON = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    exit: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    invite: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M19 8v6M16 11h6"/>'
  };

  let lobby = null;       // shared game state
  let roots = {};         // { desk, phone }
  let returning = false;
  let returnTimer = 0;

  // ── Shared pieces ──────────────────────────────────────────────────────────

  function portrait(p, size) {
    return `<span class="bk-face" style="width:${size}px;height:${size}px"><img src="${avatarBank.imageURL(p.character)}" style="${avatarBank.imageStyle(p.character)}" alt="" width="384" height="384" draggable="false"></span>`;
  }

  /** Deterministic card numbers so the card never reshuffles between renders. */
  function cardHTML(seed, size) {
    let s = seed;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const cols = COLS.map((_, ci) => {
      const pool = Array.from({ length: 15 }, (_, i) => ci * 15 + i + 1);
      const pick = [];
      while (pick.length < 5) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      return pick;
    });
    const head = COLS.map(c => `<span class="bk-card-head" style="background:${c.c}">${c.l}</span>`).join('');
    const cells = Array.from({ length: 25 }, (_, i) => i === 12 ? '<span class="bk-cell is-free">FREE</span>' : `<span class="bk-cell">${cols[i % 5][Math.floor(i / 5)]}</span>`).join('');
    return `<div class="bk-card is-${size}" aria-label="Your bingo card">${head}${cells}</div>`;
  }

  const me = () => lobby.players.find(p => p.id === lobby.me);
  const host = () => lobby.players.find(p => p.id === lobby.host);
  const playing = () => lobby.players.filter(p => !lobby.out.has(p.id));
  const unready = () => playing().filter(p => p.id !== lobby.host && !lobby.ready.has(p.id));
  const statusOf = p => lobby.out.has(p.id) ? 'Sitting out' : p.id === lobby.host ? 'Host' : lobby.ready.has(p.id) ? 'Ready' : 'Not ready';

  function barHTML(key, desk) {
    // The phone in a game gets the quiet Play on the TV / on this phone switch.
    const right = window.PartyPrototype?.topBarHTML(key, desk, desk ? {} : { screen: lobby.screen }) || '';
    return `<header class="bk-bar ${desk ? 'is-desk' : ''}">
      <div class="bk-bar-start">
        <button class="kit-circle bk-exit" data-bk="exit" aria-label="Exit the game">${svg(ICON.close, 22)}</button>
        ${desk ? '<img class="bk-logo" src="assets/bingo/logo.webp" alt="Bingo" width="1024" height="304">' : ''}
      </div>
      <div class="header-party">${right}</div>
    </header>`;
  }

  function dockHTML() {
    const mine = me();
    const out = lobby.out.has(lobby.me);
    const ready = lobby.ready.has(lobby.me);
    const waiting = unready().filter(p => p.id !== lobby.me).length;
    const h = host();
    let caption;
    if (out) caption = 'You’re watching this round';
    else if (!ready) caption = `${esc(h.name)} can start once everyone’s ready`;
    else if (waiting) caption = `Waiting for ${waiting} more ${waiting === 1 ? 'player' : 'players'} · tap to undo`;
    else caption = `Waiting for ${esc(h.name)} to start the game · tap to undo`;
    return `<footer class="bk-dock">
      ${out ? '' : `<button class="bk-primary bk-ready ${ready ? 'is-on' : ''}" data-bk="ready" aria-pressed="${ready}">${ready ? `${svg(ICON.check, 20)} Ready` : 'I’m Ready'}</button>`}
      <p class="bk-caption" aria-live="polite">${caption}</p>
      <button class="bk-secondary" data-bk="sit">${svg(ICON.exit, 18)}${out ? 'Join back in' : 'Sit Out'}</button>
    </footer>`;
    void mine;
  }

  function stepperHTML() {
    return `<div class="bk-stepper"><button data-bk="fewer" aria-label="One fewer card" ${lobby.cards === 1 ? 'disabled' : ''}>−</button><b>${lobby.cards === 1 ? '1 card' : lobby.cards + ' cards'}</b><button data-bk="more" aria-label="One more card" ${lobby.cards === 4 ? 'disabled' : ''}>+</button></div>`;
  }

  function stackHTML(size) {
    const backs = Array.from({ length: lobby.cards - 1 }, (_, n) => `<span class="bk-card-back" style="transform:rotate(${(n + 1) * 2}deg) translateY(${-(n + 1) * 7}px)"></span>`).join('');
    return `<div class="bk-card-stack">${backs}${cardHTML(7, size)}</div>`;
  }

  function seatHTML(p, size) {
    const tick = lobby.ready.has(p.id) && p.id !== lobby.host ? `<i class="bk-tick">${svg(ICON.check, 11)}</i>` : '';
    const crown = p.id === lobby.host ? '<i class="bk-crown" aria-label="Host"><svg width="16" height="12" viewBox="0 0 16 12"><path d="M1 3.5 4.5 7 8 1l3.5 6L15 3.5 13.5 11h-11z" fill="#FFDA0A" stroke="#1c1b17" stroke-width="1.2" stroke-linejoin="round"/></svg></i>' : '';
    return `<span class="bk-seat-face ${lobby.out.has(p.id) ? 'is-out' : ''}">${portrait(p, size)}${crown}${tick}</span>`;
  }

  // ── Desktop ────────────────────────────────────────────────────────────────

  function renderDesk() {
    const r = roots.desk;
    const mine = me();
    const open = MAX_SEATS - lobby.players.length;
    const seats = Array.from({ length: MAX_SEATS }, (_, i) => {
      const p = lobby.players[i];
      if (!p) return `<li class="bk-dseat is-open"><span class="bk-empty">${i + 1}</span><b>Open</b></li>`;
      return `<li class="bk-dseat ${p.id === lobby.me ? 'is-me' : ''}">${seatHTML(p, 44)}<span><b>${esc(p.name)}</b><small>${[p.id === lobby.me && 'You', statusOf(p)].filter(Boolean).join(' · ')}</small></span></li>`;
    }).join('');
    r.innerHTML = `<div class="bk-desk">
      <img class="bk-bg" src="assets/bingo/stage-set-clear.webp" alt="">
      ${barHTML('game-desk', true)}
      <div class="bk-body">
        <section class="bk-me" aria-label="Your seat">
          <p class="bk-eyebrow">You’re playing as</p>
          <p class="bk-name">${portrait(mine, 36)} ${esc(mine.name)}</p>
          ${stackHTML('desk')}
          ${stepperHTML()}
          ${dockHTML()}
        </section>
        <section class="bk-roster" aria-label="Players">
          <h2>${open === 1 ? '1 seat open' : open + ' seats open'}</h2>
          <ul>${seats}</ul>
          <p class="bk-sign">The host starts the game when everyone’s in.</p>
        </section>
      </div>
    </div>`;
  }

  // ── Phone ──────────────────────────────────────────────────────────────────

  function renderPhone() {
    const r = roots.phone;
    if (!r) return;
    const shown = 4;
    const open = MAX_SEATS - lobby.players.length;
    const strip = Array.from({ length: shown }, (_, i) => {
      const p = lobby.players[i];
      if (!p) return `<li class="bk-pseat is-open"><span class="bk-empty">${i + 1}</span><b>Open</b></li>`;
      return `<li class="bk-pseat">${seatHTML(p, 46)}<b>${p.id === lobby.me ? 'You' : esc(p.name)}</b></li>`;
    }).join('');
    const more = lobby.players.length > shown ? `+${lobby.players.length - shown}` : `+${MAX_SEATS - shown}`;
    r.innerHTML = `<div class="bk-phone">
      ${barHTML('game-phone', false)}
      <div class="bk-phone-body">
        ${lobby.screen === 'tv' ? remoteHTML() : `
        <section class="bk-proster" aria-label="Players">
          <div class="bk-proster-top"><h2>Players</h2><span>${open === 1 ? '1 seat open' : open + ' seats open'}</span></div>
          <ul>${strip}<li class="bk-pseat is-open"><span class="bk-empty">${more}</span><b>More</b></li></ul>
          <button type="button" class="bk-invite-btn" data-action="invite">${svg(ICON.invite, 20)}Invite friends</button>
        </section>
        <div class="bk-phone-mid">
          ${stackHTML('phone')}
          ${stepperHTML()}
        </div>`}
        ${dockHTML()}
      </div>
    </div>`;
  }

  /** Play on the TV: Bingo's phone controller (crucible-game-bingo apps/controller
      LobbyController): dealt-in name, blurred card fan, stepper, invite card. */
  function remoteHTML() {
    const mine = me();
    const backs = Array.from({ length: lobby.cards - 1 }, (_, n) => `<span class="bk-card-back" style="transform:rotate(${(n + 1) * 2}deg) translateY(${-(n + 1) * 7}px)"></span>`).join('');
    return `<section class="bk-remote" aria-label="Bingo controller">
      <p class="bk-remote-tv">${svg('<rect x="2.5" y="4.5" width="19" height="12.5" rx="2"/><path d="M8 20.5h8M12 17v3.5"/>', 16)}Playing on the TV</p>
      <p class="bk-remote-eyebrow">You’re dealt in as</p>
      <div class="bk-remote-name"><b>${esc(mine?.name || 'You')}</b><span class="bk-remote-reroll" aria-hidden="true">${svg('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>', 18)}</span></div>
      <div class="bk-remote-fan" aria-hidden="true">${backs}${cardHTML(5, 'phone')}</div>
      ${stepperHTML()}
      <div class="bk-remote-invite"><span class="bk-remote-invite-icon">${svg(ICON.invite, 20)}</span><span class="bk-remote-invite-copy">It’s more fun<i>playing together.</i></span><button type="button" class="bk-remote-invite-btn" data-action="invite">Invite</button></div>
    </section>`;
  }

  /** The party menu's switch: move the game between this phone and the TV. */
  function switchScreen() {
    if (!lobby) return;
    lobby.screen = lobby.screen === 'tv' ? 'phone' : 'tv';
    render();
  }

  function render() {
    if (!lobby) return;
    const focusKey = document.activeElement?.closest?.('[data-bk]')?.dataset.bk;
    const inPhone = !!document.activeElement?.closest?.('#bingo-phone-lobby');
    renderDesk();
    renderPhone();
    if (focusKey) (inPhone ? roots.phone : roots.desk)?.querySelector(`[data-bk="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  // ── Exit for everyone ──────────────────────────────────────────────────────

  function confirmExit(root) {
    if (returning || root.querySelector('.bk-confirm')) return;
    window.PartyPrototype?.dismissOverlays?.({ keepGame: true });
    const el = document.createElement('div');
    el.className = 'bk-confirm';
    el.innerHTML = `<div class="bk-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="bk-confirm-h" aria-describedby="bk-confirm-p">
      <h3 id="bk-confirm-h">Exit the game for everyone?</h3>
      <p id="bk-confirm-p">This ends Bingo on every device. The whole party heads back to the hub together.</p>
      <div class="bk-confirm-actions">
        <button class="bk-danger" data-bk-confirm="exit">Exit anyway</button>
        <button class="bk-stay" data-bk-confirm="stay">Keep playing</button>
      </div>
    </div>`;
    el.addEventListener('click', e => {
      if (e.target === el) return closeConfirm(root);
      const b = e.target.closest('[data-bk-confirm]');
      if (!b) return;
      if (b.dataset.bkConfirm === 'stay') closeConfirm(root);
      else { closeConfirm(root, false); endGame(null); }
    });
    root.append(el);
    el.querySelector('.bk-stay').focus({ preventScroll: true });
  }

  function closeConfirm(root, refocus = true) {
    const el = root?.querySelector('.bk-confirm');
    if (!el) return;
    el.remove();
    if (refocus) root.querySelector('.bk-exit')?.focus({ preventScroll: true });
  }

  /** Ends the game on every device. `by` is the player who ended it; null means you. */
  function endGame(by) {
    if (!lobby || returning) return;
    returning = true;
    window.PartyPrototype?.dismissOverlays?.({ keepGame: true });
    window.PartyInviteShare?.close({ restore: false });
    Object.values(roots).forEach(r => r && closeConfirm(r, false));
    const who = by && by.id !== lobby.me ? by : null;
    const heading = who ? `${esc(who.name)} ended the game` : 'You ended the game';
    const tiles = ICONS.map((id, i) => `<span class="bk-tile" style="--tile:${TILE_COLORS[i]};--i:${i}"><img src="assets/hub-return/${id}.webp" alt="" width="256" height="256"></span>`).join('');
    const face = who ? `<span class="bk-return-by">${portrait(who, 40)}</span>` : '';
    // The return screen sits beside the game layer (in #hub / the phone screen), not
    // inside it, so the game can be swapped for the hub while it is still dark.
    Object.values(roots).forEach(r => {
      if (!r || r.hidden) return;
      const el = document.createElement('div');
      el.className = `bk-return ${r === roots.phone ? 'is-phone' : 'is-desk'}`;
      el.setAttribute('role', 'status');
      el.innerHTML = `<div class="bk-return-scrim"></div>
        <div class="bk-return-grid" aria-hidden="true">${tiles}</div>
        <div class="bk-return-copy">${face}<h2>${heading}</h2><p>Heading back to the hub together…</p><span class="bk-return-bar"><i style="animation-duration:${RETURN_MS - 500}ms"></i></span></div>`;
      r.parentElement.append(el);
      requestAnimationFrame(() => el.classList.add('is-in'));
    });
    returnTimer = setTimeout(() => {
      // 1. While the screen is still dark, swap the game for the hub underneath…
      const back = lobby?.onBack;
      if (typeof back === 'function') back(); else hide();
      returning = false;
      // 2. …then fade the return screen away onto the hub (no flash of the game).
      const screens = document.querySelectorAll('.bk-return');
      screens.forEach(el => el.classList.add('is-out'));
      returnTimer = setTimeout(() => {
        screens.forEach(el => el.remove());
        window.PartyPrototype?.toast?.(who ? `${who.name} ended Bingo. Everyone’s back at the hub.` : 'Bingo ended. Everyone’s back at the hub.');
      }, reduced() ? 120 : 420);
    }, reduced() ? 1600 : RETURN_MS);
  }

  // ── Wiring ─────────────────────────────────────────────────────────────────

  function onClick(e) {
    if (!lobby || returning) return;
    const b = e.target.closest('[data-bk]');
    if (!b) return;
    const root = b.closest('#bingo-lobby, #bingo-phone-lobby');
    switch (b.dataset.bk) {
      case 'exit': return confirmExit(root);
      case 'ready': lobby.ready.has(lobby.me) ? lobby.ready.delete(lobby.me) : lobby.ready.add(lobby.me); break;
      case 'sit': lobby.out.has(lobby.me) ? lobby.out.delete(lobby.me) : (lobby.out.add(lobby.me), lobby.ready.delete(lobby.me)); break;
      case 'fewer': lobby.cards = Math.max(1, lobby.cards - 1); break;
      case 'more': lobby.cards = Math.min(4, lobby.cards + 1); break;
      default: return;
    }
    render();
  }

  function createRoots() {
    const hub = document.getElementById('hub');
    if (!roots.desk) {
      const r = document.createElement('section');
      r.id = 'bingo-lobby';
      r.hidden = true;
      r.setAttribute('aria-label', 'Bingo');
      r.addEventListener('click', onClick);
      hub.appendChild(r);
      roots.desk = r;
    }
    const phone = document.getElementById('phone-hub');
    if (phone && !roots.phone) {
      const r = document.createElement('section');
      r.id = 'bingo-phone-lobby';
      r.hidden = true;
      r.setAttribute('aria-label', 'Bingo on your phone');
      r.addEventListener('click', onClick);
      phone.appendChild(r);
      roots.phone = r;
    }
  }

  // Escape closes the exit dialog (and is swallowed while everyone heads home),
  // ahead of the launch demo's own capture-phase Escape → back-to-hub.
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !lobby) return;
    if (returning) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const open = Object.values(roots).find(r => r?.querySelector('.bk-confirm'));
    if (open) { e.preventDefault(); e.stopImmediatePropagation(); closeConfirm(open); }
  }, true);


  function show(options) {
    const input = options || {};
    const ctx = window.PartyPrototype?.getContext() || { players: [], currentId: null };
    const players = (Array.isArray(input.players) ? input.players : ctx.players).slice(0, MAX_SEATS).map(p => ({ id: String(p.id), name: String(p.name || 'Player'), character: avatarBank.resolve(p.character).id }));
    const launcher = input.launcher && players.find(p => p.id === String(input.launcher.id)) || players[0];
    lobby = { players, host: launcher.id, me: ctx.currentId, ready: new Set([launcher.id]), out: new Set(), cards: 1, onBack: input.onBack, screen: 'phone' };
    // The current player is always seated, even if the launch list omitted them.
    if (!players.some(p => p.id === lobby.me)) {
      const cur = ctx.players.find(p => p.id === lobby.me);
      if (cur) players.push({ id: cur.id, name: cur.name, character: avatarBank.resolve(cur.character).id });
    }
    returning = false;
    clearTimeout(returnTimer);
    document.querySelectorAll('.bk-return').forEach(el => el.remove());
    createRoots();
    render();
    Object.values(roots).forEach(r => { if (r) { r.hidden = false; r.setAttribute('aria-hidden', 'false'); } });
    window.PartyPhoneLaunch?.reveal(); // the phone's launch fades away onto its lobby
    return roots.desk;
  }

  function hide() {
    clearTimeout(returnTimer);
    returning = false;
    Object.values(roots).forEach(r => { if (r) { r.hidden = true; r.setAttribute('aria-hidden', 'true'); r.innerHTML = ''; } });
    lobby = null;
  }

  function readyAll() {
    if (!lobby) return false;
    playing().forEach(p => lobby.ready.add(p.id));
    render();
    return true;
  }

  function focus() {
    roots.desk?.querySelector('.bk-ready, .bk-secondary')?.focus({ preventScroll: true });
  }

  /** The party changed (join, profile edit, leave): refresh the bars and seats. */
  function refresh() { if (lobby && !returning) render(); }

  window.PartyBingoLobby = { show, hide, focus, readyAll, refresh, endGame, switchScreen, isOpen: () => !!lobby };
}());
