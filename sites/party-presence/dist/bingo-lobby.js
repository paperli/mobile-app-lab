(function () {
  'use strict';

  const avatarBank = window.PartyAvatarBank;
  const MAX_SEATS = 10;
  const QR_SVG = "<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 29 29\" shape-rendering=\"crispEdges\"><path fill=\"#F6EFD8\" d=\"M0 0h29v29H0z\"/><path stroke=\"#1C1B17\" d=\"M0 0.5h7m2 0h2m1 0h4m1 0h1m4 0h7M0 1.5h1m5 0h1m1 0h2m1 0h1m3 0h1m1 0h2m1 0h1m1 0h1m5 0h1M0 2.5h1m1 0h3m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m3 0h1m1 0h3m1 0h1M0 3.5h1m1 0h3m1 0h1m1 0h2m1 0h1m2 0h2m1 0h1m2 0h1m1 0h1m1 0h3m1 0h1M0 4.5h1m1 0h3m1 0h1m3 0h2m1 0h3m3 0h2m1 0h1m1 0h3m1 0h1M0 5.5h1m5 0h1m3 0h1m1 0h3m1 0h1m5 0h1m5 0h1M0 6.5h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7M8 7.5h6m4 0h1M0 8.5h1m5 0h1m1 0h1m3 0h1m1 0h2m1 0h1m2 0h3m2 0h3M0 9.5h1m2 0h1m1 0h1m1 0h4m1 0h1m1 0h1m2 0h1m1 0h1m3 0h2m1 0h2M1 10.5h2m1 0h5m1 0h1m7 0h1m1 0h1m2 0h1M5 11.5h1m2 0h2m2 0h1m1 0h3m2 0h3m3 0h1M0 12.5h2m2 0h4m3 0h1m1 0h2m3 0h1m1 0h1m1 0h2m4 0h1M1 13.5h4m2 0h4m1 0h3m2 0h3m2 0h3m2 0h2M0 14.5h1m3 0h3m1 0h1m2 0h7m2 0h1m1 0h5M0 15.5h1m3 0h2m2 0h3m2 0h2m1 0h1m6 0h2m1 0h1m1 0h1M2 16.5h1m1 0h4m1 0h1m1 0h2m1 0h2m2 0h2m5 0h2M0 17.5h1m1 0h1m2 0h1m1 0h1m1 0h4m3 0h1m2 0h2m1 0h3m1 0h3M0 18.5h2m1 0h6m1 0h5m1 0h4m2 0h1m1 0h2m2 0h1M0 19.5h1m4 0h1m2 0h1m1 0h3m1 0h3m1 0h3m2 0h2M0 20.5h1m1 0h1m1 0h4m1 0h1m2 0h1m5 0h7m1 0h3M8 21.5h1m4 0h1m2 0h2m2 0h1m3 0h2M0 22.5h7m2 0h1m1 0h5m1 0h4m1 0h1m1 0h3M0 23.5h1m5 0h1m2 0h5m4 0h3m3 0h1m3 0h1M0 24.5h1m1 0h3m1 0h1m2 0h1m3 0h1m1 0h3m1 0h7m1 0h1M0 25.5h1m1 0h3m1 0h1m3 0h1m5 0h2m1 0h2m4 0h3M0 26.5h1m1 0h3m1 0h1m5 0h2m7 0h7M0 27.5h1m5 0h1m2 0h2m1 0h1m3 0h1m1 0h1m2 0h1m1 0h1m1 0h2m1 0h1M0 28.5h7m1 0h7m4 0h1m1 0h6\"/></svg>\n";
  const check = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let root = null;
  let lobby = null;
  let frameObserver = null;
  let layoutFrame = null;

  function escape(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function safePlayer(player, index) {
    const value = player && typeof player === 'object' ? player : {};
    return {
      id: String(value.id == null ? 'bingo-player-' + index : value.id),
      name: String(value.name || 'Player ' + (index + 1)).trim().slice(0, 40) || 'Player ' + (index + 1),
      character: avatarBank.resolve(value.character).id
    };
  }

  function picture(player, className) {
    return '<span class="' + className + '"><img src="' + avatarBank.imageURL(player.character) + '" style="' + avatarBank.imageStyle(player.character) + '" alt="" width="384" height="384" draggable="false"></span>';
  }

  function playerSeat(player, index) {
    const ready = lobby.ready.has(player.id);
    return '<li class="bingo-lobby-seat" data-seat="' + index + '">' +
      picture(player, 'bingo-lobby-avatar') +
      '<div class="bingo-lobby-player-text"><span class="bingo-lobby-player-name" title="' + escape(player.name) + '">' + escape(player.name) + '</span>' +
      '<div class="bingo-lobby-player-status"><button type="button" class="bingo-lobby-ready" data-bingo-ready="' + escape(player.id) + '" aria-pressed="' + ready + '" aria-label="' + escape(player.name) + (ready ? ' is ready. Mark as waiting.' : ' is waiting. Mark as ready.') + '">' + (ready ? check + 'Ready' : 'Waiting') + '</button>' +
      '<span class="bingo-lobby-card-count" aria-label="1 bingo card"><span class="bingo-lobby-card-fan" aria-hidden="true"><i></i><i></i><i></i></span>1</span></div></div></li>';
  }

  function emptySeat(index) {
    return '<li class="bingo-lobby-seat bingo-lobby-seat-open" aria-label="Seat ' + (index + 1) + ', open"><span class="bingo-lobby-open-avatar" aria-hidden="true">' + (index + 1) + '</span><span>Open seat</span></li>';
  }

  function render() {
    const allReady = lobby.players.length > 0 && lobby.players.every(function (player) { return lobby.ready.has(player.id); });
    const openSeats = MAX_SEATS - lobby.players.length;
    const seatHTML = lobby.players.map(playerSeat).join('') + Array.from({ length: openSeats }, function (_, index) { return emptySeat(index + lobby.players.length); }).join('');
    root.innerHTML = '<div class="bingo-lobby-screen">' +
      '<div class="bingo-lobby-stage-wrap"><div class="bingo-lobby-stage">' +
      '<h1 class="bingo-lobby-sr" id="bingo-lobby-heading" tabindex="-1">Weekend Bingo lobby</h1>' +
      '<img class="bingo-lobby-logo" src="assets/bingo/logo.webp" alt="Bingo" width="1024" height="304" draggable="false">' +
      '<section class="bingo-lobby-join" aria-label="Join the Bingo room"><div class="bingo-lobby-qr">' + QR_SVG + '</div>' +
      '<div class="bingo-lobby-room"><span class="bingo-lobby-room-url">weekend.com/party</span><span class="bingo-lobby-room-code" aria-label="Room code 6 0 4 2 9 1">604 291</span></div></section>' +
      '<p class="bingo-lobby-join-caption">Scan to join</p>' +
      '<section class="bingo-lobby-roster" aria-labelledby="bingo-lobby-roster-title"><div class="bingo-lobby-roster-header"><h2 id="bingo-lobby-roster-title">Your party is here</h2><span>' + (openSeats ? openSeats + ' seats open' : 'Table’s full') + '</span></div>' +
      '<ul class="bingo-lobby-seats">' + seatHTML + '</ul></section>' +
      '<div class="bingo-lobby-podium"><div class="bingo-lobby-ready-copy" aria-live="polite" aria-atomic="true"><strong>' + (allReady ? 'Everyone’s ready!' : 'Ready when you are.') + '</strong><span>' + (allReady ? 'Your game night starts here.' : 'Get your party settled in.') + '</span></div>' +
      '</div></div></div></div>';
    scheduleLayout();
  }

  function fitStageToFrame() {
    if (!root || root.hidden) return;
    const wrap = root.querySelector('.bingo-lobby-stage-wrap');
    if (!wrap) return;
    const compact = root.clientWidth <= 1050;
    root.dataset.layout = compact ? 'compact' : 'stage';
    if (compact) {
      root.style.setProperty('--bingo-stage-width', '100%');
      return;
    }
    const width = Math.min(wrap.clientWidth, Math.max(1, wrap.clientHeight) * 16 / 9);
    root.style.setProperty('--bingo-stage-width', Math.floor(width) + 'px');
  }

  function scheduleLayout() {
    if (layoutFrame !== null) return;
    layoutFrame = requestAnimationFrame(function () {
      layoutFrame = null;
      fitStageToFrame();
    });
  }

  function createRoot() {
    const hub = document.getElementById('hub');
    if (!hub) throw new Error('The Bingo lobby requires the hub preview frame.');
    if (root) {
      if (root.parentElement !== hub) hub.appendChild(root);
      return;
    }
    root = document.createElement('section');
    root.id = 'bingo-lobby';
    root.hidden = true;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-labelledby', 'bingo-lobby-heading');
    root.addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target.closest('button') : null;
      if (!target || !lobby) return;
      if (target.hasAttribute('data-bingo-ready')) {
        const id = target.getAttribute('data-bingo-ready');
        if (!lobby.players.some(function (player) { return player.id === id; })) return;
        if (lobby.ready.has(id)) lobby.ready.delete(id);
        else lobby.ready.add(id);
        render();
        const replacement = Array.from(root.querySelectorAll('[data-bingo-ready]')).find(function (button) { return button.getAttribute('data-bingo-ready') === id; });
        if (replacement) replacement.focus({ preventScroll: true });
        return;
      }
    });
    root.addEventListener('keydown', function (event) {
      if (!lobby || root.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (typeof lobby.onBack === 'function') lobby.onBack();
        else hide();
      }
    });
    hub.appendChild(root);
    if (typeof ResizeObserver !== 'undefined') frameObserver = new ResizeObserver(scheduleLayout);
  }

  function show(options) {
    const input = options || {};
    const players = (Array.isArray(input.players) ? input.players : []).slice(0, MAX_SEATS).map(safePlayer);
    const candidate = input.launcher && typeof input.launcher === 'object' ? safePlayer(input.launcher, 0) : players[0] || safePlayer({ name: 'Your party' }, 0);
    const launcher = players.find(function (player) { return player.id === candidate.id; }) || candidate;
    lobby = { players: players, launcher: launcher, ready: new Set(players.some(function (player) { return player.id === launcher.id; }) ? [launcher.id] : []), onBack: input.onBack, onReplay: input.onReplay };
    createRoot();
    render();
    root.hidden = false;
    root.setAttribute('aria-hidden', 'false');
    root.scrollTop = 0;
    if (frameObserver) frameObserver.observe(root);
    scheduleLayout();
    return root;
  }

  function hide() {
    if (!root || root.hidden) return;
    root.hidden = true;
    root.setAttribute('aria-hidden', 'true');
    if (frameObserver) frameObserver.disconnect();
    if (layoutFrame !== null) cancelAnimationFrame(layoutFrame);
    layoutFrame = null;
  }

  function readyAll() {
    if (!lobby || !root) return false;
    lobby.players.forEach(function (player) { lobby.ready.add(player.id); });
    render();
    return true;
  }

  function focus() {
    if (!root || root.hidden) return;
    const target = root.querySelector('#bingo-lobby-heading') || root.querySelector('[data-bingo-ready]');
    if (target) target.focus({ preventScroll: true });
  }

  window.PartyBingoLobby = { show: show, hide: hide, focus: focus, readyAll: readyAll };
}());
