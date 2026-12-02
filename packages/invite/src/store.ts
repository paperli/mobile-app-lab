// One shared store drives both devices on the stage, so the host's phone and
// the friend's device react to each other without a server. Each scenario is a
// short script of steps; screens read the step and dispatch the next one.
import { useSyncExternalStore } from 'react';

export type ScenarioId = 'fighter' | 'bingo-phone' | 'bingo-desktop';

export type Step =
  // host (always the phone on the left)
  | 'lobby' // host in the lobby, second slot empty
  | 'share' // iOS share sheet up
  | 'compose' // Messages compose with the invite prefilled
  // friend
  | 'inbox' // the message arrives on the friend's device
  | 'join' // invite landing page in the browser (name + Join)
  | 'clip' // bingo-phone: App Clip card over the join page (Play, or get the full app)
  | 'store' // App Store page for Weekend (off the main path, from the App Clip card)
  | 'opening' // Weekend app launching into the lobby
  | 'select' // fighter: character select in the browser
  | 'joined' // the friend is in the lobby; host sees the slot fill
  | 'ready' // bingo: every non-host player tapped I'm Ready, so the host can start
  | 'setup' // bingo-phone detour: Sam pressed Sit Out, back on the in-app name step
  | 'started'; // bingo: the room host pressed Start

export interface Scenario {
  id: ScenarioId;
  game: 'fighter' | 'bingo';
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
};

export const isScenarioId = (v: unknown): v is ScenarioId => typeof v === 'string' && v in SCENARIOS;

export interface State {
  scenario: ScenarioId;
  step: Step;
  guestName: string;
  /** Fighter ids; the host's pick is preset so the friend sees an opponent. */
  hostFighter: string;
  guestFighter: string | null;
  guestReady: boolean;
  /** Bingo: joined players in join order. The first one is the room host (crown + Start). */
  order: Who[];
  hostName: string;
  /** Sam has used Sit Out at least once (so the name step is a return visit). */
  guestLeft: boolean;
  /** bingo-phone: Sam took the full-app route from the App Clip card. */
  fullApp: boolean;
  /** Bingo: players who closed the game with ✕ (out of the party, seat freed). */
  /** Who pressed ✕ → Exit for everyone. The game is over on every device; both head back to the hub. */
  ended: Who | null;
  /** Everyone has landed on the hub after an exit (the Weekend app is portrait, so a landscape game's phone turns back). */
  home: boolean;
  /** Bingo: non-host players who tapped I'm Ready. The host never needs to. */
  ready: Who[];
  /** Bumps on restart so screens can reset local state via `key`. */
  run: number;
}

const initial = (scenario: ScenarioId, run = 0): State => ({
  scenario,
  step: 'lobby',
  guestName: '',
  hostFighter: 'max',
  guestFighter: null,
  guestReady: false,
  order: ['host'],
  hostName: HOST_NAME,
  guestLeft: false,
  fullApp: false,
  ended: null,
  home: false,
  ready: [],
  run,
});

let state: State = initial('fighter');
const listeners = new Set<() => void>();

export function getState() {
  return state;
}
export function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function go(step: Step, patch: Partial<State> = {}) {
  set({ ...patch, step });
}
export function restart(scenario: ScenarioId = state.scenario) {
  state = initial(scenario, state.run + 1);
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

/** The link that goes out in the message. */
export const inviteUrl = (s: State) => `weekend.com/join/${scenario(s).game === 'fighter' ? 'cc' : 'bingo'}-${ROOM_CODE.toLowerCase()}`;

/** The message body; the link goes on its own line so Messages unfurls it. */
export const inviteText = (s: State) =>
  scenario(s).game === 'fighter'
    ? `Think you can take me? 🥊 Fight me in Cerebral Combat on Weekend. Play on your phone or computer.`
    : `Saved you a seat at Bingo 🎉 Play with me on Weekend, on your phone or computer.`;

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
  if (s.scenario === 'bingo-desktop' && s.step === 'join') return 'joining';
  if (s.scenario === 'bingo-phone' && s.step === 'setup') return 'joining';
  // Sending the invite doesn't hold a seat: it stays Open until the friend is actually joining.
  return null;
}

export function bingoSeats(s: State): BSeat[] {
  const nameOf = (w: Who) => (w === 'host' ? s.hostName : guestName(s));
  const seats: BSeat[] = s.order.map((w, i) => ({ who: w, name: nameOf(w), state: 'joined', crown: i === 0, ready: i > 0 && s.ready.includes(w) }));
  if (!s.order.includes('host')) seats.push({ who: 'host', name: nameOf('host'), state: 'joining' });
  const g = guestConn(s);
  if (g && g !== 'joined') seats.push({ who: 'guest', name: nameOf('guest'), state: g });
  return seats;
}

export const roomHost = (s: State): Who | null => s.order[0] ?? null;
/** Joined players (not the host) who haven't tapped I'm Ready. They block Start, like Joining. */
export const notReady = (seats: BSeat[]) => seats.filter((x) => x.state === 'joined' && !x.crown && !x.ready).length;

/** I'm Ready is a toggle. Sam's tap moves the script on; un-readying moves it back. */
export function toggleReady(who: Who) {
  const st = getState();
  const on = !st.ready.includes(who);
  const ready = on ? [...st.ready, who] : st.ready.filter((w) => w !== who);
  const step = who === 'guest' && (st.step === 'joined' || st.step === 'ready') ? (on ? 'ready' : 'joined') : st.step;
  set({ ready, step });
}

export const joiningCount = (s: State) => bingoSeats(s).filter((x) => x.state === 'joining').length;

export function joinParty(who: Who, patch: Partial<State> = {}) {
  const st = getState();
  const order = st.order.includes(who) ? st.order : [...st.order, who];
  // Sam's Join moves the script on; Maya rejoining is a detour and doesn't.
  const step = who === 'guest' ? 'joined' : st.step;
  set({ ...patch, order, step });
}

/** ✕ → Exit for everyone: the game ends on every device and the party heads back to the hub together. */
export function endGame(by: Who) {
  set({ ended: by });
}

export function leaveParty(who: Who) {
  const st = getState();
  const order = st.order.filter((w) => w !== who);
  const ready = st.ready.filter((w) => w !== who);
  if (who === 'host') set({ order, ready });
  else set({ order, ready, guestLeft: true, step: st.scenario === 'bingo-phone' ? 'setup' : 'join' });
}
