import { games, mountHub } from './hub.mjs';
import { mountLaunch } from './launch.js';
import { createVotingSession } from './voting-state.js';
import { players, roomFromParams } from './party.mjs';
import { canInvite, emptyVotingState } from './voting-rules.mjs';

const gameById = new Map(games.map(game => [game.id, game]));
const playerById = new Map(players.map(player => [player.id, player]));
const params = new URL(location.href).searchParams;
const room = roomFromParams(params);
const current = playerById.get(params.get('player')) ?? players[0];
const phone = params.get('device') === 'phone';
document.body.dataset.device = phone ? 'phone' : 'desktop';
document.title = `${current.name} · Party Voting · Weekend`;
let state = emptyVotingState();
let mic = true;
let pointer = null;
let pendingChip = null;
let countdownInterval;
let tipsFrame;

const byId = id => document.getElementById(id);
const party = byId('voting-party');
const header = byId('voting-header');
const hubRoot = byId('voting-main');
const launchRoot = byId('voting-launch');
const cursor = byId('voting-cursor');
const cursorChip = byId('voting-cursor-chip');
const tileTips = byId('voting-tile-tips');
const edgeTop = byId('voting-edge-top');
const edgeBottom = byId('voting-edge-bottom');
const announcement = byId('voting-announcement');
const dialog = byId('voting-dialog');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const avatarBank = window.PartyAvatarBank;
const topBar = window.PartyTopBar;
const tipTargets = new Map();
let describedTile;
const inlineTip = document.createElement('div');
inlineTip.className = 'voting-tip voting-tile-tip';
inlineTip.innerHTML = '<span id="voting-inline-time" class="voting-tip-time" data-vote-time></span>';

function portrait(character, delay = 0) {
  return `<span class="portrait" style="--delay:${delay}s"><span class="portrait-core"><img src="../party-presence/${avatarBank.imageURL(character)}" style="${avatarBank.imageStyle(character)}" alt="" width="64" height="64" draggable="false"></span></span>`;
}

function chip(player, mine = false, showName = true) {
  return `<span class="voting-chip${mine ? ' is-mine' : ''}" data-chip-player="${player.id}" style="--chip-color:${player.color}" ${showName ? `title="${player.name}"` : ''}>${portrait(player.character)}</span>`;
}

function inParty() {
  return state.members.includes(current.id);
}

function invitees() {
  return players.filter(player => canInvite(state, current.id, player.id));
}

function renderParty() {
  const hadFocus = party.contains(document.activeElement);
  const active = inParty();
  const members = state.members.map(id => playerById.get(id));
  const incoming = state.invitations.filter(({ to }) => to === current.id);
  party.innerHTML = topBar.markup({
    key: 'voting', desk: !phone, players: members, current, signedIn: true, mic, menuOpen: false, portrait, partyActive: active,
  });
  if (active && members.length > 1) party.querySelector('.kit-invite-dot')?.remove();
  const menu = party.querySelector('.kit-menu');
  for (const item of menu.querySelectorAll('[data-profile-edit], [data-action="get-support"], hr')) item.remove();
  if (!invitees().length) menu.querySelector('[data-action="invite"]')?.remove();
  if (active) {
    menu.insertAdjacentHTML('afterbegin', `<p class="kit-menu-h">Party <span>${members.length === 1 ? 'Only you' : `${members.length} players`}</span></p>`);
  }
  if (incoming.length) {
    menu.querySelector('.kit-menu-players').insertAdjacentHTML('afterend', incoming.map(({ from }) =>
      `<button type="button" class="kit-menu-item" role="menuitem" data-voting-invite-from="${from}">Accept ${playerById.get(from).name}’s invitation</button>`
    ).join(''));
  }
  party.toggleAttribute('data-incoming-invitation', incoming.length > 0);
  const trigger = party.querySelector('.kit-party-toggle');
  if (incoming.length) trigger.setAttribute('aria-label', `${trigger.getAttribute('aria-label')}, party invitation pending`);
  if (hadFocus) trigger.focus();
  topBar.voice(active && mic);
}

function togglePartyMenu(show, restoreFocus = false) {
  const trigger = party.querySelector('.kit-party-toggle');
  const menu = party.querySelector('.kit-menu');
  menu.hidden = !show;
  trigger.setAttribute('aria-expanded', String(show));
  if (show) menu.querySelector('button').focus();
  if (restoreFocus) trigger.focus();
}

function openDialog(content, { confirm = false } = {}) {
  if (!party.querySelector('.kit-menu').hidden) togglePartyMenu(false, true);
  dialog.classList.toggle('party-confirm', confirm);
  if (confirm) {
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-describedby', 'voting-dialog-description');
  } else {
    dialog.removeAttribute('role');
    dialog.removeAttribute('aria-describedby');
  }
  const close = '<form method="dialog"><button class="voting-dialog-close" aria-label="Close" autofocus>×</button></form>';
  dialog.innerHTML = confirm ? content : close + content;
  dialog.showModal();
  hub.stopPreviews();
  updateCursor();
}

function openPlayer(player) {
  openDialog(`<div class="voting-dialog-player">${chip(player, player === current)}<div><h2 id="voting-dialog-title">${player.name}</h2><p>${player === current ? 'You' : 'In your party'}</p></div></div>`);
}

function openInvite() {
  const choices = invitees();
  const list = choices.map(player =>
    `<button type="button" class="voting-dialog-invite" data-voting-invite="${player.id}">${chip(player)}<span>Invite ${player.name}</span></button>`
  ).join('');
  openDialog(`<h2 id="voting-dialog-title">Invite to Party</h2>${list ? `<div class="voting-dialog-actions">${list}</div>` : '<p>Wait for a player to accept your invitation.</p>'}`);
}

function openLeave() {
  openDialog(`<form method="dialog" class="party-confirm__surface">
    <div class="party-confirm__heading">
      <h2 class="party-confirm__title" id="voting-dialog-title">Leave party?</h2>
      <button type="submit" class="party-confirm__close" aria-label="Close dialog">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="party-confirm__divider" aria-hidden="true"></div>
    <p class="party-confirm__description" id="voting-dialog-description">${hubRoot.hidden ? 'You’ll stay in this game.' : 'You’ll stay on the hub.'}</p>
    <div class="party-confirm__actions">
      <button type="submit" class="party-confirm__button" data-variant="secondary" autofocus>Cancel</button>
      <button type="button" class="party-confirm__button" data-variant="danger" data-voting-leave>Leave Party</button>
    </div>
  </form>`, { confirm: true });
}

function sendPartyCommand(type, otherId) {
  return Promise.resolve(session.dispatch({ type, playerId: current.id, otherId })).then(success => {
    if (!success) announcement.textContent = 'Couldn’t update your party. Try again when connected.';
  });
}

function updateCursor() {
  const show = Boolean(pointer?.overHub && inParty() && !dialog.open && !hubRoot.hidden && state.connected !== false);
  cursor.hidden = !show;
  hubRoot.toggleAttribute('data-voting-hand', show);
  if (!show) return;
  cursorChip.toggleAttribute('data-empty', Boolean(state.votes[current.id]));
  cursor.style.translate = `${pointer.x}px ${pointer.y}px`;
}

function rememberPointer(event) {
  if (phone || !['mouse', 'pen'].includes(event.pointerType)) {
    pointer = null;
  } else {
    pointer = {
      x: event.clientX,
      y: event.clientY,
      overHub: event.target instanceof Element && hubRoot.contains(event.target),
    };
  }
  updateCursor();
}

function visibleArea(button) {
  const surface = button.querySelector('.vote-tile-art') ?? button;
  const rect = surface.getBoundingClientRect();
  const availableHeight = Math.max(0, Math.min(rect.bottom, innerHeight) -
    Math.max(rect.top, header.getBoundingClientRect().bottom));
  const availableWidth = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
  return { rect, visible: availableHeight >= Math.min(rect.height / 2, 54) && availableHeight > 0 && availableWidth > 0 };
}

function voteButtons(gameId) {
  const buttons = [...hubRoot.querySelectorAll('button[data-vote-game]')];
  return gameId ? buttons.filter(button => button.dataset.voteGame === gameId) : buttons;
}

function renderChips() {
  for (const button of voteButtons()) {
    const id = button.dataset.voteGame;
    const voters = players.filter(player => state.votes[player.id] === id);
    const names = voters.map(player => player === current ? 'You' : player.name);
    const mine = state.votes[current.id] === id;
    button.setAttribute('aria-pressed', String(mine));
    const action = !inParty() ? 'Invite players to vote for' : mine ? 'Pick up your chip from' : 'Vote for';
    button.setAttribute('aria-label', `${action} ${gameById.get(id).title}${names.length ? `. Votes from ${names.join(', ')}` : ''}`);
    button.toggleAttribute('data-has-votes', voters.length > 0);
    button.toggleAttribute('data-my-vote', mine);
    button.disabled = state.connected === false;

    const stack = button.querySelector('[data-vote-chips]');
    if (!stack) continue;
    // Preserve existing DOM chips so only new votes reveal, even when the leader changes.
    for (const existing of [...stack.children]) {
      if (!voters.some(player => player.id === existing.dataset.chipPlayer)) existing.remove();
      else existing.classList.toggle('is-mine', existing.dataset.chipPlayer === current.id);
    }
    for (const player of voters) {
      if (!stack.querySelector(`[data-chip-player="${player.id}"]`)) {
        stack.insertAdjacentHTML('beforeend', chip(player, player === current));
      }
    }
  }
}

function chipAt(button) {
  const node = button?.querySelector(`[data-chip-player="${current.id}"]`);
  const rect = node?.getBoundingClientRect();
  return rect && rect.width ? { x: rect.left, y: rect.top } : null;
}

function travelChip(from, to, target) {
  if (!from || !to || reduceMotion.matches) return;
  const flight = document.createElement('div');
  flight.className = 'voting-chip-flight';
  flight.innerHTML = chip(current, true);
  flight.style.translate = `${from.x}px ${from.y}px`;
  document.body.append(flight);
  const animation = flight.animate([
    { transform: 'translate(0, 0) scale(1)' },
    { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(.82)` },
  ], { duration: 240, easing: 'cubic-bezier(.2,.75,.2,1)' });
  const uncover = () => {
    flight.remove();
    if (target?.dataset.chipFlightId === animation.id) delete target.dataset.chipFlightId;
  };
  if (target) {
    animation.id = String(performance.now());
    target.dataset.chipFlightId = animation.id;
  }
  animation.finished.then(uncover, uncover);
}

function onVote(gameId, button, pointerClick) {
  if (state.connected === false || hubRoot.hidden) return;
  if (!inParty()) {
    openInvite();
    return;
  }
  const oldGame = state.votes[current.id];
  const oldButton = oldGame === gameId ? button : voteButtons(oldGame).find(candidate => visibleArea(candidate).visible);
  const heldRect = pointerClick && !cursor.hidden ? cursorChip.getBoundingClientRect() : null;
  const point = heldRect ? { x: heldRect.left, y: heldRect.top } : null;
  const pending = { player: current.id, gameId, oldGame, point, button, fromChip: oldGame ? chipAt(oldButton) : null };
  pendingChip = pending;
  Promise.resolve(session.dispatch({ type: 'vote', playerId: current.id, gameId })).then(success => {
    if (success === false && pendingChip === pending) pendingChip = null;
  });
}

function countdownLabel() {
  const seconds = Math.ceil((state.deadline - Date.now()) / 1000);
  return seconds > 0 ? `Starts in ${seconds}s` : 'Starting…';
}

function updateCountdown() {
  const label = countdownLabel();
  for (const time of document.querySelectorAll('[data-vote-time]')) {
    if (time.textContent !== label) time.textContent = label;
  }
}

function renderEdge(edge, items) {
  const signature = items.map(({ game, voters, leading }) =>
    `${game.id}:${voters.map(voter => voter.id).join(',')}:${leading}`).join('|');
  if (edge.dataset.signature !== signature) {
    edge.dataset.signature = signature;
    edge.innerHTML = items.map(({ game, voters, leading }) => {
      const names = voters.map(player => player === current ? 'you' : player.name).join(', ');
      return `<button class="voting-tip voting-edge-tip" type="button" data-tip-game="${game.id}" ${leading ? 'data-leading' : ''}
          aria-label="Go to ${game.title}. Votes from ${names}.">
        <img class="voting-tip-art" src="${game.art}" width="96" height="54" alt="" draggable="false">
        <span class="voting-tip-content">
          <span class="voting-tip-chips" aria-hidden="true">${voters.map(player => `<span class="voting-tip-voter">${chip(player, player === current, false)}<span class="voting-tip-name">${player.name}</span></span>`).join('')}</span>
          ${leading ? `<span class="voting-tip-time" data-vote-time>${countdownLabel()}</span>` : ''}
        </span>
      </button>`;
    }).join('');
  }
  edge.hidden = items.length === 0;
  if (edge.hidden) return;

  const halfWidth = edge.offsetWidth / 2;
  const center = (items[0].center + items.at(-1).center) / 2;
  const padding = 12;
  edge.style.setProperty('--edge-center', `${Math.max(halfWidth + padding, Math.min(innerWidth - halfWidth - padding, center))}px`);
  items.forEach(({ center: targetX }, index) => {
    const tip = edge.children[index];
    const { left, width } = tip.getBoundingClientRect();
    tip.style.setProperty('--tip-tail-x', `${Math.max(12, Math.min(width - 12, targetX - left))}px`);
  });
}

function tipSlot(button) {
  return button.closest('[data-vote-card]').querySelector('[data-vote-tip-slot]');
}

function placeTileTip(item, headerBottom) {
  const button = item?.target.button;
  if (describedTile !== button) describedTile?.removeAttribute('aria-describedby');
  describedTile = button;
  if (!button) {
    inlineTip.remove();
    tileTips.hidden = true;
    return;
  }

  const slot = tipSlot(button);
  const card = button.getBoundingClientRect();
  const slotRect = slot.getBoundingClientRect();
  const aboveTile = slotRect.bottom > innerHeight && card.top >= headerBottom + slotRect.height + 8;
  const host = aboveTile ? tileTips : slot;
  tileTips.hidden = !aboveTile;
  inlineTip.dataset.tipGame = item.game.id;
  if (inlineTip.parentElement !== host) host.append(inlineTip);
  if (aboveTile) {
    inlineTip.style.left = `${card.left + card.width / 2}px`;
    inlineTip.style.top = `${card.top - inlineTip.offsetHeight - 8}px`;
  } else {
    inlineTip.style.removeProperty('left');
    inlineTip.style.removeProperty('top');
  }
  button.setAttribute('aria-describedby', 'voting-inline-time');
}

function updateTips() {
  let onTile;
  const above = [];
  const below = [];
  const top = header.getBoundingClientRect().bottom;
  const focus = (edgeTop.contains(document.activeElement) || edgeBottom.contains(document.activeElement))
    ? document.activeElement.dataset.tipGame : null;
  const voting = state.deadline && !hubRoot.hidden && state.connected !== false;
  const leader = voting ? state.leader : null;
  for (const button of voteButtons()) {
    const slot = tipSlot(button);
    slot.hidden = button.dataset.voteGame !== leader;
  }
  tipTargets.clear();
  if (voting) {
    for (const gameId of new Set(Object.values(state.votes))) {
      const game = gameById.get(gameId);
      if (!game) continue;
      const voters = players.filter(player => state.votes[player.id] === gameId);
      const positions = voteButtons(gameId).map(button => ({ button, ...visibleArea(button) }));
      const visible = positions.find(position => position.visible);
      const distance = ({ rect }) => Math.max(top - rect.bottom, rect.top - innerHeight, 0);
      const target = visible ?? positions.sort((a, b) => distance(a) - distance(b))[0];
      if (!target) continue;
      const { rect } = target;
      const item = { game, voters, leading: gameId === state.leader, target, center: rect.left + rect.width / 2 };
      tipTargets.set(gameId, target.button);
      if (visible) {
        if (item.leading) onTile = item;
      }
      else (rect.top + rect.height / 2 < (top + innerHeight) / 2 ? above : below).push(item);
    }
  }
  placeTileTip(onTile, top);
  for (const items of [above, below]) items.sort((a, b) => a.center - b.center);
  renderEdge(edgeTop, above);
  renderEdge(edgeBottom, below);
  edgeTop.style.top = `${top + 12}px`;
  if (voting) updateCountdown();

  if (focus && !document.activeElement.dataset.tipGame) {
    const next = [...edgeTop.children, ...edgeBottom.children].find(tip => tip.dataset.tipGame === focus);
    (next ?? tipTargets.get(focus))?.focus({ preventScroll: true });
  }
}

function queueTips() {
  cancelAnimationFrame(tipsFrame);
  tipsFrame = requestAnimationFrame(() => {
    updateTips();
    if (pointer) pointer.overHub = hubRoot.contains(document.elementFromPoint(pointer.x, pointer.y));
    updateCursor();
  });
}

function goToVote(event) {
  const tip = event.target.closest('[data-tip-game]');
  if (tip) hub.revealGame(tip.dataset.tipGame, tipTargets.get(tip.dataset.tipGame))?.focus({ preventScroll: true });
}

function showHub() {
  hubRoot.hidden = false;
  launchRoot.hidden = true;
  launchRoot.replaceChildren();
  hubRoot.setAttribute('tabindex', '-1');
  hubRoot.focus({ preventScroll: true });
  announcement.textContent = 'Back in the game hub.';
  queueTips();
}

function leaveGame() {
  if (state.launchedGame) session.dispatch({ type: 'reset' });
  else showHub();
}

function onState(next) {
  const previous = state;
  state = next.members.includes(current.id) ? next : {
    ...emptyVotingState(), members: next.members, invitations: next.invitations, connected: next.connected,
  };
  if (next.members.join() !== previous.members.join() ||
    JSON.stringify(next.invitations) !== JSON.stringify(previous.invitations)) renderParty();
  const leftParty = previous.members.includes(current.id) && !inParty();
  if (leftParty) pendingChip = null;
  const newInvite = state.invitations.find(({ from, to }) => to === current.id &&
    !previous.invitations.some(invitation => invitation.from === from && invitation.to === to));
  const launched = gameById.get(state.launchedGame);
  if (launched && state.launchedGame !== previous.launchedGame) {
    hub.stopPreviews();
    if (dialog.open) dialog.close();
    togglePartyMenu(false);
    hubRoot.hidden = true;
    launchRoot.hidden = false;
    window.scrollTo(0, 0);
    if (launchRoot.firstElementChild?.dataset.game !== launched.id) {
      mountLaunch(launchRoot, { game: launched, onBack: leaveGame });
    }
    announcement.textContent = `${launched.title} launched for the party.`;
  } else if (!launched && previous.launchedGame && inParty()) {
    showHub();
  } else if (leftParty) {
    announcement.textContent = 'You left the party.';
  } else if (newInvite) {
    announcement.textContent = `${playerById.get(newInvite.from).name} invited you to a party. Open your player menu to join.`;
  } else if (state.deadline && state.leader !== previous.leader) {
    announcement.textContent = `${gameById.get(state.leader).title} is starting in ${Math.ceil(Math.max(0, state.deadline - Date.now()) / 1000)} seconds.`;
  } else if (!state.deadline && previous.deadline) {
    announcement.textContent = 'Game countdown cancelled.';
  }
  renderChips();
  clearInterval(countdownInterval);
  if (state.deadline && state.connected !== false) countdownInterval = setInterval(updateCountdown, 100);
  updateCursor();
  queueTips();

  if (pendingChip?.player === current.id && !launched && state.votes[current.id] !== pendingChip.oldGame) {
    const actual = state.votes[current.id];
    const { gameId, point, fromChip, button } = pendingChip;
    if (actual === gameId) {
      const target = button.dataset.voteGame === gameId && visibleArea(button).visible ? button : undefined;
      travelChip(fromChip ?? point, chipAt(target), target?.querySelector(`[data-chip-player="${current.id}"]`));
    } else if (!actual && fromChip && point) {
      travelChip(fromChip, point, cursorChip);
      announcement.textContent = 'You picked up your chip.';
    }
    pendingChip = null;
  }
}

party.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.action === 'toggle-party') {
    const show = button.getAttribute('aria-expanded') !== 'true';
    togglePartyMenu(show, !show);
  } else if (button.dataset.action === 'toggle-mic' && inParty()) {
    mic = !mic;
    topBar.setMic(mic);
    topBar.voice(mic);
  } else if (button.dataset.action === 'invite') {
    openInvite();
  } else if (button.dataset.action === 'leave-party' && inParty()) {
    openLeave();
  } else if (button.dataset.votingInviteFrom) {
    togglePartyMenu(false, true);
    sendPartyCommand('accept-invite', button.dataset.votingInviteFrom);
  } else if (button.dataset.edit) {
    openPlayer(playerById.get(button.dataset.edit));
  }
});
document.addEventListener('click', event => {
  if (!party.contains(event.target)) togglePartyMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !party.querySelector('.kit-menu').hidden) {
    togglePartyMenu(false, true);
  } else if (inParty() && !dialog.open && topBar.isMicShortcut(event)) {
    event.preventDefault();
    mic = !mic;
    topBar.setMic(mic);
    topBar.voice(mic);
  }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && event.target.closest('.kit-menu')) {
    event.preventDefault();
    const items = [...party.querySelectorAll('.kit-menu button')];
    const index = items.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
      (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  }
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
  const button = event.target.closest('button');
  if (button?.dataset.votingInvite) {
    dialog.close();
    sendPartyCommand('invite', button.dataset.votingInvite);
  } else if (button?.hasAttribute('data-voting-leave')) {
    dialog.close();
    sendPartyCommand('leave');
  }
});
dialog.addEventListener('close', updateCursor);
edgeTop.addEventListener('click', goToVote);
edgeBottom.addEventListener('click', goToVote);
window.addEventListener('pointermove', rememberPointer, { passive: true });
window.addEventListener('pointerdown', rememberPointer, { passive: true });
document.documentElement.addEventListener('pointerleave', () => {
  pointer = null;
  updateCursor();
});
window.addEventListener('blur', () => {
  pointer = null;
  updateCursor();
});
window.addEventListener('scroll', queueTips, { passive: true });
window.addEventListener('resize', queueTips);
const resizeObserver = new ResizeObserver(queueTips);
resizeObserver.observe(hubRoot);
resizeObserver.observe(header);

renderParty();
cursorChip.innerHTML = chip(current, true);
const hub = mountHub(hubRoot, { onVote, onChange: () => { renderChips(); queueTips(); } });
const session = createVotingSession(room, onState);
