import { advanceVoting, emptyVotingState, isRoomId, isVotingCommand } from './voting-rules.mjs';

export { VOTE_SECONDS } from './voting-rules.mjs';

function browserSession(roomId, onChange) {
  const prefix = `party-voting:${roomId}:`;
  const actor = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const operations = new Map();
  let sequence = 0;
  let latestAt = 0;
  let expiry;
  let channel;
  let storage;

  try {
    storage = window.localStorage;
  } catch {
    // The view still works when embedded without storage access.
  }
  if (typeof BroadcastChannel === 'function') channel = new BroadcastChannel(prefix);

  function remember(operation) {
    if (!operation || typeof operation.actor !== 'string' || !Number.isSafeInteger(operation.sequence) ||
      !Number.isSafeInteger(operation.at) || !isVotingCommand(operation)) return false;
    const key = `${operation.actor}:${operation.sequence}`;
    if (operations.has(key)) return false;
    operations.set(key, operation);
    latestAt = Math.max(latestAt, operation.at);
    return true;
  }

  function rememberStored(value) {
    try {
      return remember(JSON.parse(value));
    } catch {
      return false;
    }
  }

  function syncStorage() {
    if (!storage) return;
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key?.startsWith(prefix)) rememberStored(storage.getItem(key));
    }
  }

  function derive(at) {
    // Individual commands keep simultaneous writes from overwriting each other.
    const ordered = [...operations.values()].sort((a, b) =>
      a.at - b.at || a.actor.localeCompare(b.actor) || a.sequence - b.sequence);
    const state = ordered.reduce(advanceVoting, emptyVotingState());
    return advanceVoting(state, { at });
  }

  function refresh() {
    clearTimeout(expiry);
    const at = Date.now();
    const state = derive(at);
    if (state.deadline !== null) expiry = setTimeout(refresh, state.deadline - at);
    onChange(state);
  }

  function dispatch(command) {
    syncStorage();
    const at = Math.max(Date.now(), latestAt + 1);
    if (command.type === 'vote' && derive(at).launchedGame) {
      refresh();
      return false;
    }

    const operation = { ...command, at, actor, sequence: ++sequence };
    remember(operation);
    try {
      storage?.setItem(`${prefix}${actor}:${sequence}`, JSON.stringify(operation));
    } catch {
      // Open views can still share commands over the channel.
    }
    channel?.postMessage(operation);
    refresh();
    return true;
  }

  function syncFromEvent(event) {
    if (event.key?.startsWith(prefix) && rememberStored(event.newValue)) refresh();
  }

  if (channel) channel.onmessage = ({ data }) => {
    if (remember(data)) refresh();
  };
  window.addEventListener('storage', syncFromEvent);
  syncStorage();
  refresh();

  return {
    dispatch,
    destroy() {
      clearTimeout(expiry);
      channel?.close();
      window.removeEventListener('storage', syncFromEvent);
    },
  };
}

function networkSession(roomId, onChange) {
  const endpoint = new URL(`./api/rooms/${roomId}`, import.meta.url);
  const source = new EventSource(`${endpoint}/events`);
  const controller = new AbortController();
  let pending = Promise.resolve();
  let state = { ...emptyVotingState(), connected: false };

  source.onmessage = ({ data }) => {
    const { serverTime, voting } = JSON.parse(data);
    const deadline = voting.deadline === null ? null : Date.now() + voting.deadline - serverTime;
    state = { ...voting, deadline, connected: true };
    onChange(state);
  };
  source.onerror = () => {
    if (state.connected) {
      state = { ...state, connected: false };
      onChange(state);
    }
  };
  onChange(state);

  function dispatch(command) {
    // Keep successive clicks from the same view in order at the server.
    pending = pending.then(async () => {
      if (controller.signal.aborted || !state.connected) return false;
      try {
        const response = await fetch(`${endpoint}/commands`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(command),
          signal: controller.signal,
        });
        return response.ok;
      } catch {
        return false;
      }
    });
    return pending;
  }

  return {
    dispatch,
    destroy() {
      controller.abort();
      source.close();
    },
  };
}

export function createVotingSession(roomId, onChange) {
  const room = isRoomId(roomId) ? roomId : 'demo';
  const session = window.partyVotingNetwork ? networkSession(room, onChange) : browserSession(room, onChange);
  return {
    dispatch: command => isVotingCommand(command) && session.dispatch(command),
    destroy: session.destroy,
  };
}
