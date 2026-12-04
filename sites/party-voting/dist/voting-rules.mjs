export const VOTE_SECONDS = 10;

const playerIds = new Set(['ken', 'mia', 'jules', 'alex']);

export const isPlayerId = value => playerIds.has(value);
export const isGameId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/.test(value);
export const isRoomId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,47}$/i.test(value);

export function isVotingCommand({ type, playerId, gameId, otherId }) {
  if (type === 'reset') return true;
  if (!isPlayerId(playerId)) return false;
  if (type === 'vote') return isGameId(gameId);
  if (type === 'leave') return true;
  return (type === 'invite' || type === 'accept-invite') && isPlayerId(otherId) && playerId !== otherId;
}

export function emptyVotingState() {
  return { members: [], invitations: [], votes: {}, deadline: null, leader: null, launchedGame: null };
}

export function canInvite({ members, invitations }, from, to) {
  return isPlayerId(from) && isPlayerId(to) && from !== to &&
    (!members.length || members.includes(from) !== members.includes(to)) &&
    !invitations.some(invitation => invitation.from === from && invitation.to === to);
}

function findLeader(votes) {
  const counts = new Map();
  for (const gameId of Object.values(votes)) {
    counts.set(gameId, (counts.get(gameId) ?? 0) + 1);
  }

  // Iteration starts with the earliest active vote, which breaks a tie.
  let leader = null;
  let bestCount = 0;
  for (const [gameId, count] of counts) {
    if (count > bestCount) {
      leader = gameId;
      bestCount = count;
    }
  }
  return leader;
}

export function advanceVoting(state, { type = 'tick', at = Date.now(), playerId, gameId, otherId } = {}) {
  if (state.deadline !== null && at >= state.deadline) {
    state = { ...state, deadline: null, launchedGame: state.leader };
  }
  if (type === 'reset') {
    return { ...emptyVotingState(), members: state.members, invitations: state.invitations };
  }
  if (type === 'invite' && canInvite(state, playerId, otherId)) {
    return { ...state, invitations: [...state.invitations, { from: playerId, to: otherId }] };
  }
  if (type === 'accept-invite' && state.invitations.some(({ from, to }) => from === otherId && to === playerId)) {
    const members = [...new Set([...state.members, otherId, playerId])];
    const invitations = state.invitations.filter(({ from, to }) => canInvite({ members, invitations: [] }, from, to));
    return { ...state, members, invitations };
  }
  if (type === 'leave' && state.members.includes(playerId)) {
    const members = state.members.filter(id => id !== playerId);
    const invitations = state.invitations.filter(({ from, to }) => from !== playerId && to !== playerId);
    if (!members.length) return { ...emptyVotingState(), invitations };

    const votes = { ...state.votes };
    delete votes[playerId];
    const leader = findLeader(votes);
    return { ...state, members, invitations, votes, leader, deadline: leader ? state.deadline : null };
  }
  if (state.launchedGame) return state;
  if (type !== 'vote' || !state.members.includes(playerId) || !isGameId(gameId)) return state;

  const votes = { ...state.votes };
  delete votes[playerId];
  if (state.votes[playerId] !== gameId) votes[playerId] = gameId;

  const leader = findLeader(votes);
  const launchedGame = Object.keys(votes).length === state.members.length ? leader : null;
  return {
    ...state,
    votes,
    deadline: leader && !launchedGame ? state.deadline ?? at + VOTE_SECONDS * 1000 : null,
    leader,
    launchedGame,
  };
}
