// #top-bar: every state of the shared top bar, live, on phone, desktop and a
// landscape game. Mirrors what the flows and the party-presence hub use:
// lobby ✕ (Exit for everyone → back to the hub), gameplay ‹, hub logo, the mic
// (canary voice pulse / muted), the stacking party with its ⋯ menu (Invite to
// Party, Edit Profile, Get Support, Leave Party), and Cerebral Combat's see-through 44px bar that taps to show/hide.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { BingoCard, TopBar, type BarMode } from './bingo';
import { PartyOverlay } from './fighter';
import { BackToHub } from './hubreturn';
import { asset, type BSeat, type Who } from './store';

const PAIR: BSeat[] = [
  { who: 'host', name: 'Maya', state: 'joined', crown: true },
  { who: 'guest', name: 'Sam', state: 'joined', ready: true },
];
const SOLO = [PAIR[0]];
/** A bigger party for the stacking rules (you are Maya, always rightmost). */
const BIG: BSeat[] = [
  PAIR[0],
  PAIR[1],
  { who: 'p3' as Who, name: 'Priya', state: 'joined', ready: true, color: '#1B9E5C' },
  { who: 'p4' as Who, name: 'Jordan', state: 'joined', color: '#4C6EF5' },
  { who: 'p5' as Who, name: 'Taylor', state: 'joined', ready: true, color: '#E86AA6' },
  { who: 'p6' as Who, name: 'Chris', state: 'joined', color: '#9B5DE5' },
  { who: 'p7' as Who, name: 'Dana', state: 'joined', color: '#57C6D4' },
];

type Demo = { key: string; title: string; note?: string; mode: BarMode; lifecycle?: boolean; seats?: BSeat[]; micOn?: boolean; menuOpen?: boolean; tall?: boolean; narrow?: boolean; exit?: boolean; screen?: boolean };

const LIFECYCLE: Demo = { key: 'party-lifecycle', title: 'Party lifecycle', mode: 'hub', lifecycle: true };

const PHONE: Demo[] = [
  LIFECYCLE,
  { key: 'lobby', title: 'Game lobby', note: 'Press ✕: “Exit the game for everyone?” → Exit anyway ends it on every device, plays the back-to-the-hub screen and lands on the phone hub.', mode: 'lobby', exit: true },
  { key: 'game', title: 'Gameplay', note: '‹ goes back out of the round.', mode: 'game' },
  { key: 'hub', title: 'Hub', note: 'The Weekend logo takes the left slot; nothing to close.', mode: 'hub' },
  { key: 'muted', title: 'Mic', note: 'A toggle. On, the canary ring is driven by your mic’s input volume, not a looping animation: it grows as you speak louder and rests when you’re quiet (the level is simulated in this prototype). Muted, it turns red and the headset is struck through.', mode: 'lobby', micOn: false },
  { key: 'big', title: 'Big party', note: 'You sit on the right, fully shown; everyone else tucks leftwards. A narrow bar stacks up to 4 circles and folds the rest into +N.', mode: 'hub', seats: BIG },
  { key: 'menu', title: 'Party menu', note: 'The circles (with the ⋯ badge) open every player, then Invite to Party, Edit Profile, Get Support and Leave Party.', mode: 'lobby', menuOpen: true, tall: true },
  {
    key: 'screen',
    title: 'I’m on TV',
    note: 'Phones in a game only (never the hub or desktop): a quiet switch under Get Support moves the game between this phone (the web game in the app’s web modal) and the TV, with the phone as the controller. Tap it to flip. The flows show it on Bingo and Cerebral Combat.',
    mode: 'lobby',
    menuOpen: true,
    tall: true,
    screen: true,
  },
];

const DESK: Demo[] = [
  LIFECYCLE,
  { key: 'lobby', title: 'Game lobby', note: '✕ exits for everyone and lands on the desktop hub.', mode: 'lobby', exit: true },
  { key: 'game', title: 'Gameplay', note: '‹ goes back out of the round.', mode: 'game' },
  { key: 'hub', title: 'Hub', note: 'The Weekend logo on the left; the mic and the party on the right.', mode: 'hub' },
  { key: 'muted', title: 'Mic muted', note: 'Hover the mic for its shortcut. When it’s on, the ring follows your input volume (simulated here), so the party can see who’s talking.', mode: 'lobby', micOn: false },
  { key: 'big', title: 'Big party, wide bar', note: 'A bar 720px or wider spreads up to 6 circles; past that, the leftmost fold into +N.', mode: 'hub', seats: BIG },
  { key: 'narrow', title: 'Big party, narrow bar', note: 'Under 720px the circles stack (4 max).', mode: 'hub', seats: BIG, narrow: true },
  { key: 'menu', title: 'Party menu', note: 'Click your own circle (the one with the ⋯ badge) to open it. It lists every player, then Invite to Party, Edit Profile, Get Support and Leave Party.', mode: 'lobby', menuOpen: true, tall: true },
];

function Body({ mode, desk, tv }: { mode: BarMode; desk?: boolean; tv?: boolean }) {
  if (mode === 'hub') return <p className="tb-fill">Weekend hub</p>;
  if (tv) return <p className="tb-fill">Bingo on the TV · this phone is the controller</p>;
  if (mode === 'game')
    return (
      <div className="tb-card">
        <BingoCard seed={11} size={desk ? 'desk' : 'phone'} />
      </div>
    );
  return <p className="tb-fill">Bingo lobby</p>;
}

function Frame({ d, desk, hotkey }: { d: Demo; desk?: boolean; hotkey?: boolean }) {
  const [ended, setEnded] = useState(false);
  const [run, setRun] = useState(0);
  const [plays, setPlays] = useState<'phone' | 'tv'>('phone');
  const initialParty = { active: !d.lifecycle, seats: d.lifecycle ? SOLO : d.seats ?? PAIR };
  const [party, setParty] = useState(initialParty);
  const { active, seats } = party;
  const guestJoined = seats.length > 1;
  const status = !active
    ? 'No party. Use the invite circle and simulate a friend accepting the invite.'
    : guestJoined
      ? 'Party started. Use your badge menu to leave, or simulate your friend leaving first.'
      : 'Only you in the party. Use the invite circle to bring someone in, or choose Leave Party.';
  const hub = d.mode === 'hub';
  const bar = (
    <TopBar
      key={run}
      seats={seats}
      me="host"
      partyActive={active}
      desk={desk}
      mode={d.mode}
      micOn={d.micOn}
      menuOpen={d.menuOpen}
      hotkey={hotkey}
      onExit={d.exit ? () => setEnded(true) : () => {}}
      onLeave={() => setParty({ active: false, seats: SOLO })}
      onAcceptInvite={guestJoined ? undefined : () => setParty({ active: true, seats: PAIR })}
      screen={d.screen ? plays : undefined}
      onScreen={d.screen ? () => setPlays((v) => (v === 'tv' ? 'phone' : 'tv')) : undefined}
    />
  );
  const screen = desk ? (
    <div className={`bgd ${hub ? 'tb-hub' : ''}`}>
      {!hub && <img className="bgd-bg" src={asset('img/bingo/stage-set-clear.webp')} alt="" />}
      {bar}
      <Body mode={d.mode} desk />
    </div>
  ) : (
    <div className={`bg-phone ${hub ? 'tb-hub' : ''}`}>
      {bar}
      <Body mode={d.mode} tv={plays === 'tv'} />
    </div>
  );
  return (
    <figure className={`tb-item ${desk ? 'is-desk' : 'is-phone'} ${d.narrow ? 'is-narrow' : ''}`}>
      <div className={`tb-frame ${d.tall || ended ? 'is-tall' : ''}`} style={{ '--sa-t': desk ? '0px' : '10px', '--sa-b': '0px' } as CSSProperties}>
        {ended ? (
          <BackToHub key={run} by="host" me="host" seats={seats} desk={desk} partyActive={active}>
            {screen}
          </BackToHub>
        ) : (
          screen
        )}
      </div>
      <figcaption>
        <b>{d.title}</b> {d.lifecycle ? <span role="status">{status}</span> : d.note}
        {d.lifecycle && guestJoined && (
          <button type="button" className="tb-reset" onClick={() => setParty({ active: true, seats: SOLO })}>
            Simulate friend leaving
          </button>
        )}
        {(ended || (!d.lifecycle && !active)) && (
          <button
            type="button"
            className="tb-reset"
            onClick={() => {
              setEnded(false);
              setParty(initialParty);
              setRun((n) => n + 1);
            }}
          >
            Reset
          </button>
        )}
      </figcaption>
    </figure>
  );
}

/** Cerebral Combat (landscape): the see-through 44px bar floats over the game; tap the game to show or hide it. */
function LandscapeFrame() {
  const [shown, setShown] = useState(true);
  const [partyActive, setPartyActive] = useState(true);
  return (
    <figure className="tb-item is-land">
      <div className="tb-frame is-land" style={{ '--sa-x': '0px', '--sa-b': '0px' } as CSSProperties}>
        <div
          className="cc tb-cc"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button, .cc-party-bar, .bg-confirm, .bg-note')) return;
            setShown((v) => !v);
          }}
        >
          <img className="tb-cc-bg" src={asset('img/cc/lobby-bg.webp')} alt="" />
          <PartyOverlay
            seats={partyActive ? PAIR : SOLO}
            partyActive={partyActive}
            shown={shown}
            onToggle={() => setShown((v) => !v)}
            onLeave={() => setPartyActive(false)}
            onAcceptInvite={partyActive ? undefined : () => setPartyActive(true)}
          />
        </div>
      </div>
      <figcaption>
        <b>Landscape game</b> Cerebral Combat keeps the full screen: the 44px bar is see-through and floats over the game. Tap anywhere on the game (or the tab) to show or hide it.
      </figcaption>
    </figure>
  );
}

function Section({ title, lede, children }: { title: string; lede: ReactNode; children: ReactNode }) {
  return (
    <section className="tb-section">
      <h2 className="home-sub">{title}</h2>
      <p className="tb-lede">{lede}</p>
      {children}
    </section>
  );
}

export function TopBarStates() {
  useEffect(() => {
    document.title = 'Top bar states · Weekend prototype';
  }, []);
  return (
    <div className="home tb-page">
      <header className="home-head">
        <a href="#" aria-label="All flows">
          <img src={asset('img/weekend-logo.svg')} alt="Weekend" />
        </a>
        <span className="home-tag">Prototype</span>
      </header>
      <h1>Top bar states</h1>
      <p className="home-lede">
        The same bar follows you through the hub and games. Your badge opens the menu. The headset appears once a friend joins and stays available while you’re in the party.
      </p>
      <Section title="Phone" lede="The party stacks with you on the right, up to four circles. When the bar shows only your badge, the invite circle appears beside it.">
        <div className="tb-grid is-phone">
          {PHONE.map((d) => (
            <Frame key={d.key} d={d} />
          ))}
        </div>
      </Section>
      <Section
        title="Desktop"
        lede={
          <>
            Hover a player’s badge for their name or select it to open their profile. Your badge opens the party menu. <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>M</kbd> (Ctrl+Shift+M on Windows) toggles the Game lobby example’s mic.
          </>
        }
      >
        <div className="tb-grid is-desk">
          {DESK.map((d) => (
            <Frame key={d.key} d={d} desk hotkey={d.key === 'lobby'} />
          ))}
        </div>
      </Section>
      <Section title="Landscape game" lede="Cerebral Combat on a phone held sideways.">
        <div className="tb-grid is-desk">
          <LandscapeFrame />
        </div>
      </Section>
    </div>
  );
}
