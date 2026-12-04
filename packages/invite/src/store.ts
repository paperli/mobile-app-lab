// One shared store drives both devices on the stage, so the host's phone and
// the friend's device react to each other without a server. Each scenario is a
// short script of steps; screens read the step and dispatch the next one.
import { useSyncExternalStore } from 'react';

export type ScenarioId = 'fighter' | 'bingo-phone' | 'bingo-desktop' | 'hub-party';
export type GameId = 'fighter' | 'bingo';
export const GAME_NAMES: Record<GameId, string> = { fighter: 'Cerebral Combat', bingo: 'Bingo' };
type GamePhase = 'lobby' | 'starting' | 'playing' | 'results';

export type Step =
  // host (always the phone on the left)
  | 'lobby' // host on the hub or in the lobby, alone
  | 'share' // iOS share sheet up
  | 'compose' // Messages compose with the invite prefilled
  // friend
  | 'inbox' // the message arrives on the friend's device
  | 'join' // invite landing page in the browser (name + Join)
  | 'clip' // bingo-phone: App Clip card over the join page (Play, or get the full app)
  | 'store' // App Store page for Weekend (off the main path, from the App Clip card)
  | 'opening' // Weekend app launching into the lobby
  | 'select' // fighter: character select in the browser
  | 'joined' // the friend joined on the hub or in the game lobby
  | 'ready' // bingo: every non-host player tapped I'm Ready, so the host can start
  | 'setup' // bingo-phone detour: Sam pressed Sit Out, back on the in-app name step
  | 'started'; // the game launched from the hub, or the Bingo round started

export interface Scenario {
  id: ScenarioId;
  game: GameId;
  title: string;
  /** One-line description on the picker. */
  blurb: string;
  guestDevice: 'mac' | 'iphone';
  steps: { step: Step; label: string; device: 'host' | 'guest' }[];
}

export const HOST_NAME = 'Maya';
export const DEFAULT_GUEST_NAME = 'Sam';
export const ROOM_CODE = 'KX7Q2M';

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  fighter: {
    id: 'fighter',
    game: 'fighter',
    title: 'Cerebral Combat',
    blurb: 'Invite from the phone lobby. A friend opens the link on a Mac, adds a name and picks a fighter in the browser.',
    guestDevice: 'mac',
    steps: [
      { step: 'lobby', label: 'Host opens the lobby on their phone', device: 'host' },
      { step: 'share', label: 'Taps Share invite', device: 'host' },
      { step: 'compose', label: 'Picks Sam and sends it in Messages', device: 'host' },
      { step: 'inbox', label: 'Sam gets the message on a Mac', device: 'guest' },
      { step: 'join', label: 'Link opens the join page; Sam adds a name', device: 'guest' },
      { step: 'select', label: 'Join opens character select', device: 'guest' },
      { step: 'joined', label: 'Sam locks in: Maya vs Sam', device: 'guest' },
    ],
  },
  'bingo-phone': {
    id: 'bingo-phone',
    game: 'bingo',
    title: 'Bingo · friend on iPhone',
    blurb: 'A friend on iPhone enters a name, and Join opens a Weekend App Clip that drops them in the lobby with nothing to install.',
    guestDevice: 'iphone',
    steps: [
      { step: 'lobby', label: 'Host opens the Bingo lobby', device: 'host' },
      { step: 'share', label: 'Taps Invite', device: 'host' },
      { step: 'compose', label: 'Picks Sam and sends it in Messages', device: 'host' },
      { step: 'inbox', label: 'Sam gets the message on iPhone', device: 'guest' },
      { step: 'join', label: 'Link opens the join page; Sam adds a name', device: 'guest' },
      { step: 'clip', label: 'Join opens the App Clip card', device: 'guest' },
      { step: 'opening', label: 'Play loads the App Clip: seat 2 fills', device: 'guest' },
      { step: 'joined', label: 'Sam taps I’m Ready', device: 'guest' },
      { step: 'ready', label: 'Everyone’s ready; the host starts', device: 'host' },
      { step: 'started', label: 'Game starts', device: 'host' },
    ],
  },
  'bingo-desktop': {
    id: 'bingo-desktop',
    game: 'bingo',
    title: 'Bingo · friend on desktop',
    blurb: 'A friend on a Mac enters a name in the browser and plays Bingo right there.',
    guestDevice: 'mac',
    steps: [
      { step: 'lobby', label: 'Host opens the Bingo lobby', device: 'host' },
      { step: 'share', label: 'Taps Invite', device: 'host' },
      { step: 'compose', label: 'Picks Sam and sends it in Messages', device: 'host' },
      { step: 'inbox', label: 'Sam gets the message on a Mac', device: 'guest' },
      { step: 'join', label: 'Link opens the join page; seat 2 shows Joining', device: 'guest' },
      { step: 'joined', label: 'Sam joins and taps I’m Ready', device: 'guest' },
      { step: 'ready', label: 'Everyone’s ready; the host starts', device: 'host' },
      { step: 'started', label: 'Game starts', device: 'host' },
    ],
  },
  'hub-party': {
    id: 'hub-party',
    game: 'bingo',
    title: 'Meet up on the hub',
    blurb: 'Invite a friend from the Weekend hub. When they join from a desktop or phone, pick a game and launch it together.',
    guestDevice: 'mac',
    steps: [
      { step: 'lobby', label: 'Maya opens the Weekend hub on her phone', device: 'host' },
      { step: 'share', label: 'Maya taps Invite to Party', device: 'host' },
      { step: 'compose', label: 'Maya sends the party invite in Messages', device: 'host' },
      { step: 'inbox', label: 'Sam receives the invite in Messages', device: 'guest' },
      { step: 'join', label: 'Sam opens the link and accepts the invite', device: 'guest' },
      { step: 'joined', label: 'The party meets on the hub. Pick Bingo or Cerebral Combat', device: 'host' },
      { step: 'started', label: 'The game opens on both devices', device: 'host' },
    ],
  },
};

export const isScenarioId = (v: unknown): v is ScenarioId => typeof v === 'string' && Object.prototype.hasOwnProperty.call(SCENARIOS, v);

export interface State {
  scenario: ScenarioId;
  step: Step;
  fromParty: boolean;
  /** The invite script stays on its original route as the party moves between games. */
  game: GameId;
  gameCount: number;
  round: number;
  phase: GamePhase | 'returning' | 'hub' | 'launching';
  phaseAt: number;
  /** Devices participating in the current game, including anyone who sat out. */
  members: Who[];
  partyMembers: Who[];
  /** Devices left at their hub when another group launches a game. */
  waitingAtHub: Who[];
  launch: { game: GameId; by: Who } | null;
  guestName: string;
  /** Fighter ids; the host's pick is preset so the friend sees an opponent. */
  hostFighter: string;
  guestFighter: string | null;
  /** Bingo: joined players in join order. The first one is the room host (crown + Start). */
  order: Who[];
  hostName: string;
  /** Sam has used Sit Out at least once (so the name step is a return visit). */
  guestLeft: boolean;
  /** bingo-phone: Sam took the full-app route from the App Clip card. */
  fullApp: boolean;
  ended: { by: Who; from: GamePhase } | null;
  /** Bingo: non-host players who tapped I'm Ready. The host never needs to. */
  ready: Who[];
  /** Bumps on restart so screens can reset local state via `key`. */
  run: number;
}

const initial = (scenario: ScenarioId, run = 0, fromParty = false): State => ({
  scenario,
  step: fromParty ? 'joined' : 'lobby',
  fromParty,
  game: SCENARIOS[scenario].game,
  gameCount: 1,
  round: 1,
  phase: scenario === 'hub-party' ? 'hub' : 'lobby',
  phaseAt: Date.now(),
  members: fromParty ? ['host', 'guest'] : ['host'],
  partyMembers: fromParty ? ['host', 'guest'] : [],
  waitingAtHub: [],
  launch: null,
  guestName: '',
  hostFighter: 'max',
  guestFighter: null,
  order: scenario === 'hub-party' ? [] : fromParty ? ['host', 'guest'] : ['host'],
  hostName: HOST_NAME,
  guestLeft: false,
  fullApp: false,
  ended: null,
  ready: [],
  run,
});

let state: State = initial('fighter');
const listeners = new Set<() => void>();

export const isInviteRound = (s: State) => s.gameCount === 1 && s.round === 1;
export const isHubInvite = (s: State) => s.scenario === 'hub-party' && isInviteRound(s);

export function getState() {
  return state;
}
export function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function go(step: Step, patch: Partial<State> = {}) {
  if (!isInviteRound(state)) return;
  if (isHubInvite(state)) {
    if (state.phase !== 'hub' || state.partyMembers.length === 2 || step === 'started') return;
    if (step === 'joined' && !state.members.includes('guest')) return;
    if (!SCENARIOS['hub-party'].steps.some((item) => item.step === step)) return;
  } else if (state.phase !== 'lobby') return;
  set({ ...patch, step });
}
export function restart(scenario: ScenarioId = state.scenario, fromParty = state.fromParty) {
  state = initial(scenario, state.run + 1, scenario !== 'hub-party' && fromParty);
  listeners.forEach((l) => l());
}
export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}

export const scenario = (s: State = state) => SCENARIOS[s.scenario];

/** Index of the current step in the scenario script. The Sit Out detour sits at 'joined';
 *  the App Store side trip from the App Clip card sits at 'clip'. */
const ON_RAIL: Partial<Record<Step, Step>> = { setup: 'joined', store: 'clip' };
export const stepIndex = (s: State) => scenario(s).steps.findIndex((x) => x.step === (ON_RAIL[s.step] ?? s.step));
/** True once the flow has reached `step` (or later). */
export const reached = (s: State, step: Step) => {
  const steps = scenario(s).steps.map((x) => x.step);
  return stepIndex(s) >= steps.indexOf(step) && steps.includes(step);
};

export const guestName = (s: State) => s.guestName.trim() || DEFAULT_GUEST_NAME;
export const nameOf = (s: State, who: Who) => who === 'host' ? s.hostName : guestName(s);

/** The link that goes out in the message. */
export const inviteUrl = (s: State) => s.scenario === 'hub-party'
  ? `weekend.com/party/${ROOM_CODE.toLowerCase()}`
  : `weekend.com/join/${scenario(s).game === 'fighter' ? 'cc' : 'bingo'}-${ROOM_CODE.toLowerCase()}`;

/** The message body; the link goes on its own line so Messages unfurls it. */
export const inviteText = (s: State) => {
  if (s.scenario === 'hub-party') return 'Join my party on Weekend! Let’s pick a game together.';
  return scenario(s).game === 'fighter'
    ? `Think you can take me? 🥊 Fight me in Cerebral Combat on Weekend. Play on your phone or computer.`
    : `Saved you a seat at Bingo 🎉 Play with me on Weekend, on your phone or computer.`;
};

export const asset = (p: string) => `${import.meta.env.BASE_URL}assets/${p}`;

// ── Bingo party (Lobby Party Flow spec) ────────────────────────────────────
// Joined = pressed Join. A phone that is connected but still on the name step
// is Joining and blocks Start. Sending an invite doesn't hold a seat: the
// friend's slot stays Open until they connect. Nothing is stored for "joining":
// it is worked out from where each device is.

export type Who = 'host' | 'guest';
export type SeatState = 'joined' | 'joining' | 'invited';
export interface BSeat {
  who: Who;
  name: string;
  state: SeatState;
  crown?: boolean;
  /** Joined, not the host, and tapped I'm Ready. */
  ready?: boolean;
  /** Seat colour override (state previews with a bigger party). */
  color?: string;
}

export function guestConn(s: State): SeatState | null {
  if (s.order.includes('guest')) return 'joined';
  if (s.waitingAtHub.includes('guest')) return null;
  if (!isInviteRound(s)) return s.members.includes('guest') ? 'joining' : null;
  if (s.scenario === 'bingo-desktop' && s.step === 'join') return 'joining';
  if (s.scenario === 'bingo-phone' && s.step === 'setup') return 'joining';
  // Sending the invite doesn't hold a seat: it stays Open until the friend is actually joining.
  return null;
}

export function bingoSeats(s: State): BSeat[] {
  const seats = partySeats(s);
  if (s.members.includes('host') && !s.order.includes('host')) seats.push({ who: 'host', name: nameOf(s, 'host'), state: 'joining' });
  const g = guestConn(s);
  if (g && g !== 'joined') seats.push({ who: 'guest', name: nameOf(s, 'guest'), state: g });
  return seats;
}

export function partySeats(s: State, order = s.order): BSeat[] {
  return order.map((who, i) => ({ who, name: nameOf(s, who), state: 'joined', crown: i === 0, ready: i > 0 && s.ready.includes(who) }));
}

export function partyBarSeats(s: State, who: Who) {
  return partySeats(s, s.partyMembers.includes(who) ? s.partyMembers : [who]);
}

export const roomHost = (s: State): Who | null => s.order[0] ?? null;
/** Joined players (not the host) who haven't tapped I'm Ready. They block Start, like Joining. */
export const notReady = (seats: BSeat[]) => seats.filter((x) => x.state === 'joined' && !x.crown && !x.ready).length;

/** I'm Ready is a toggle. Sam's tap moves the script on; un-readying moves it back. */
export function toggleReady(who: Who) {
  const st = getState();
  if (st.phase !== 'lobby' || st.game !== 'bingo' || !st.order.includes(who) || who === roomHost(st)) return;
  const on = !st.ready.includes(who);
  const ready = on ? [...st.ready, who] : st.ready.filter((w) => w !== who);
  const step = isInviteRound(st) && who === 'guest' && (st.step === 'joined' || st.step === 'ready') ? (on ? 'ready' : 'joined') : st.step;
  set({ ready, step });
}

export const joiningCount = (s: State) => bingoSeats(s).filter((x) => x.state === 'joining').length;

export function joinGame(who: Who, patch: Partial<State> = {}) {
  const st = getState();
  if (st.phase !== 'lobby') return;
  const order = st.order.includes(who) ? st.order : [...st.order, who];
  const firstJoin = !st.members.includes(who);
  const members = firstJoin ? [...st.members, who] : st.members;
  const partyMembers = firstJoin && members.length > 1 ? members : st.partyMembers;
  // Sam's Join moves the script on; Maya rejoining is a detour and doesn't.
  const step = isInviteRound(st) && who === 'guest' ? 'joined' : st.step;
  set({ step, ...patch, order, members, partyMembers });
}

/** Guest acceptance opens the hub for both devices without seating anyone in a game. */
export function joinHubParty() {
  if (!isHubInvite(state) || state.phase !== 'hub' || state.step !== 'join') return;
  set({ step: 'joined', members: ['host', 'guest'], partyMembers: ['host', 'guest'] });
}

export function sitOut(who: Who, gameCount: number, run: number) {
  const st = getState();
  if (st.phase !== 'lobby' || st.game !== 'bingo' || st.gameCount !== gameCount || st.run !== run || !st.order.includes(who)) return;
  const order = st.order.filter((w) => w !== who);
  const ready = st.ready.filter((w) => w !== who);
  if (who === 'host' || !isInviteRound(st)) set({ order, ready });
  else set({ order, ready, guestLeft: true, step: st.scenario === 'bingo-phone' ? 'setup' : 'join' });
}

export function leaveParty(who: Who, run: number) {
  if (state.run !== run || !state.partyMembers.includes(who)) return;
  set({ partyMembers: state.partyMembers.filter((member) => member !== who) });
}

export function canAcceptPartyInvite(s: State) {
  return s.partyMembers.length < 2 && s.phase !== 'returning' && s.phase !== 'launching';
}

/** An accepted party invite introduces the second simulated device if it hasn't already joined. */
export function acceptPartyInvite(by: Who, run: number) {
  const st = getState();
  if (st.run !== run || isHubInvite(st) || !canAcceptPartyInvite(st)) return;
  const friend: Who = by === 'host' ? 'guest' : 'host';
  const partyMembers = [...new Set([...st.partyMembers, by, friend])];
  if (st.members.includes(friend) || st.waitingAtHub.includes(friend)) {
    set({ partyMembers });
    return;
  }
  if (st.phase === 'hub') {
    set({ partyMembers, waitingAtHub: [...st.waitingAtHub, friend] });
    return;
  }
  const step = st.game === 'fighter' ? 'select' : 'joined';
  set({
    partyMembers,
    members: [...st.members, friend],
    order: [...st.order, friend],
    ...(isInviteRound(st) && st.phase === 'lobby' && !reached(st, 'joined') ? { step } : {}),
  });
}

export function startBingo(by: Who) {
  if (state.phase !== 'lobby' || state.game !== 'bingo' || by !== roomHost(state)) return;
  const seats = bingoSeats(state);
  if (seats.some((seat) => seat.state === 'joining') || notReady(seats)) return;
  set({ phase: 'starting', phaseAt: Date.now(), step: isInviteRound(state) ? 'started' : state.step });
}

export function lockFighter(by: Who) {
  if (state.phase !== 'lobby' || state.game !== 'fighter' || !state.order.includes(by)) return;
  const solo = state.order.length === 1;
  if (!solo && (by === roomHost(state) || !fighterPick(state, by))) return;
  set({
    phase: 'starting',
    phaseAt: Date.now(),
    step: isInviteRound(state) ? 'joined' : state.step,
    ...(solo ? { guestFighter: 'james' } : {}),
  });
}

export const fighterPick = (s: State, who: Who) => who === 'host' ? s.hostFighter : s.guestFighter;

export function endGame(by: Who) {
  const { phase, members } = state;
  if (!members.includes(by) || phase === 'returning' || phase === 'hub' || phase === 'launching') return;
  set({ phase: 'returning', phaseAt: Date.now(), ended: { by, from: phase } });
}

export function canLaunchGame(s: State) {
  return s.phase === 'hub' && (!isHubInvite(s) || (s.step === 'joined' && s.partyMembers.length === 2));
}

export function launchGame(game: GameId, by: Who) {
  const { members, partyMembers, waitingAtHub } = state;
  if (!canLaunchGame(state) || (!members.includes(by) && !waitingAtHub.includes(by))) return;
  const launching = partyMembers.includes(by) ? partyMembers : [by];
  set({
    phase: 'launching',
    phaseAt: Date.now(),
    launch: { game, by },
    members: launching,
    waitingAtHub: [...members, ...waitingAtHub].filter((who) => !launching.includes(who)),
  });
}

export function finishLaunch(game: GameId) {
  const { launch, members } = state;
  if (state.phase !== 'launching' || launch?.game !== game) return;
  set({
    game,
    gameCount: state.gameCount + 1,
    step: isHubInvite(state) ? 'started' : state.step,
    order: [launch.by, ...members.filter((who) => who !== launch.by)],
    ready: [],
    round: 1,
    hostFighter: 'max',
    guestFighter: launch.by === 'guest' ? 'james' : null,
    phase: 'lobby',
    phaseAt: Date.now(),
    ended: null,
    launch: null,
  });
}

export function replayRound(by: Who) {
  if (state.phase !== 'results' || by !== roomHost(state)) return;
  set({ round: state.round + 1, phase: 'playing', phaseAt: Date.now() });
}

export function returnToLobby(by: Who, round: number) {
  if (state.round !== round || (state.phase !== 'playing' && state.phase !== 'results') || by !== roomHost(state)) return;
  set({ round: state.round + 1, phase: 'lobby', phaseAt: Date.now(), ready: [] });
}

/** Every preview observes one clock, including when switching device views on a narrow screen. */
export function advanceParty(run: number, phase: State['phase'], phaseAt: number) {
  if (state.run !== run || state.phase !== phase || state.phaseAt !== phaseAt) return;
  if (phase === 'returning') set({ phase: 'hub', phaseAt: Date.now() });
  if (phase === 'starting') set({ phase: 'playing', phaseAt: Date.now() });
  if (phase === 'playing') set({ phase: 'results', phaseAt: Date.now() });
  if (phase === 'launching' && state.launch) finishLaunch(state.launch.game);
}
