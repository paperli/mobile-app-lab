import { players, roomFromParams } from './party.mjs';

const page = new URL(location.href);
const playerPage = new URL('./player.html', page);
const devices = {
  desktop: { name: 'Desktop', width: 1200, height: 700, maxScale: 1 },
  phone: { name: 'Phone', width: 390, height: 800, maxScale: .8 },
};
const desktopStage = matchMedia('(min-width: 760px)');
const expandIcon = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6m0-6-9 9m7 0v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></svg>';

function playerURL(room, player, device) {
  const url = new URL(playerPage);
  url.search = new URLSearchParams({ room, player: player.id, device });
  return url;
}

function playerPanel(room, player) {
  const panel = document.createElement('section');
  panel.className = 'stage-player';
  panel.dataset.player = player.id;
  panel.setAttribute('aria-labelledby', `stage-${player.id}`);
  panel.innerHTML = `
    <div class="stage-player-header">
      <div class="stage-player-label">
        <img src="../party-presence/assets/portraits/${player.character}.webp" alt="" width="32" height="32" style="--seat-color:${player.color}">
        <h2 id="stage-${player.id}">${player.name}</h2>
      </div>
      <div class="stage-player-controls">
        <div class="stage-devices" role="group" aria-label="${player.name}’s device">
          <button type="button" data-device="desktop" aria-label="Desktop for ${player.name}" aria-pressed="true">Desktop</button>
          <button type="button" data-device="phone" aria-label="Phone for ${player.name}" aria-pressed="false">Phone</button>
        </div>
        <a class="stage-open" target="_blank" rel="noopener" aria-label="Open ${player.name}’s player view in a new tab" title="Open ${player.name}’s view">${expandIcon}</a>
      </div>
    </div>
    <div class="stage-viewport">
      <div class="stage-display">
        <iframe name="player-${player.id}" allow="autoplay" tabindex="0"></iframe>
      </div>
    </div>`;

  const viewport = panel.querySelector('.stage-viewport');
  const display = panel.querySelector('.stage-display');
  const frame = panel.querySelector('iframe');
  const openView = panel.querySelector('.stage-open');
  const deviceButtons = panel.querySelectorAll('[data-device]');
  let current;

  function fitFrame() {
    const { width, height, maxScale } = devices[current];
    const verticalInset = current === 'phone' ? 20 : 0;
    const availableHeight = desktopStage.matches ? viewport.clientHeight - verticalInset : Infinity;
    const scale = Math.min(viewport.clientWidth / width, availableHeight / height, maxScale);
    display.style.width = `${width * scale}px`;
    display.style.height = `${height * scale}px`;
    frame.style.transform = `scale(${scale})`;
  }

  function selectDevice(device) {
    if (current === device) return;
    current = device;
    const { name, width, height } = devices[device];
    panel.dataset.viewport = device;

    const url = playerURL(room, player, device);
    frame.title = `${player.name}’s ${name.toLowerCase()} hub`;
    frame.width = width;
    frame.height = height;
    frame.src = url;
    openView.href = url;
    for (const button of deviceButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.device === device));
    }
    fitFrame();
  }

  for (const button of deviceButtons) {
    button.addEventListener('click', () => selectDevice(button.dataset.device));
  }

  return {
    panel,
    mount() {
      selectDevice('desktop');
      new ResizeObserver(fitFrame).observe(viewport);
    },
  };
}

if (page.searchParams.has('player')) {
  playerPage.search = page.search;
  playerPage.hash = page.hash;
  location.replace(playerPage);
} else {
  const room = roomFromParams(page.searchParams);
  const grid = document.getElementById('stage-grid');
  for (const player of players) {
    const preview = playerPanel(room, player);
    grid.append(preview.panel);
    preview.mount();
  }
}
