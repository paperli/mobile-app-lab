// Cerebral Combat, re-drawn from crucible-game-knockout-district-street-fighter.
// Phone: apps/mobile (landscape only), its "Invite a friend" room
// (OnlineRoom.tsx) and the two-seat waiting screen (ReadySeats.tsx).
// Browser: the TV select scene (display/SelectScene.tsx) refit to a Safari
// window, with the mouse in place of the phone d-pad.
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import ROSTER from './fighters.json';
import { DEFAULT_GUEST_NAME, HOST_NAME, ROOM_CODE, asset, type BSeat, type Who } from './store';
import { TopBar, type PartyControls } from './bingo';
import './fighter-continuation.css';

export interface Fighter {
  id: string;
  name: string;
  civilian: string;
  role: string;
  motto: string;
  special: string;
  accent: string;
  stage: string;
  home: string;
}
export const FIGHTERS = ROSTER as Fighter[];
export const fighter = (id: string | null) => FIGHTERS.find((f) => f.id === id) ?? null;
const DEFAULT_FIGHTER = FIGHTERS[0];

const bust = (f: Fighter) => asset(`img/cc/fighters/${f.id}-bust.webp`);
const stand = (f: Fighter) => asset(`img/cc/fighters/${f.id}-stand.webp`);
const stageImg = (f: Fighter, kind: 'thumb' | 'panel' | 'blur') => asset(`img/cc/stages/${f.stage}-${kind}.webp`);

const P1 = '#3b82f6';
const P2 = '#f72149';
const CC_GAME = { name: 'Cerebral Combat', logo: asset('img/cc/logo.webp') };

/**
 * The invite link's landing page in the browser, before character select:
 * who challenged you (with their fighter), your name, and Join the fight.
 * Same job as Bingo's join page, in Cerebral Combat's pixel/arcade look.
 */
export function CCJoinPage({ host, hostFighter, name, onName, onJoin }: { host: string; hostFighter: string; name: string; onName: (v: string) => void; onJoin: () => void }) {
  const f = fighter(hostFighter) ?? DEFAULT_FIGHTER;
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const joinTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(joinTimer.current), []);
  const valid = name.trim().length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) {
      input.current?.focus();
      return;
    }
    if (busy) return;
    setBusy(true);
    joinTimer.current = window.setTimeout(onJoin, 700);
  };
  return (
    <div className="cc ccj">
      <img className="ccj-bg" src={asset('img/cc/keyart.webp')} alt="" />
      <div className="ccj-glow" />
      <main className="ccj-main">
        <figure className="ccj-host" style={{ '--seat-c': P1 } as CSSProperties}>
          <img className="ccj-host-stage" src={stageImg(f, 'panel')} alt="" />
          <img className="ccj-host-bust" src={bust(f)} alt="" />
          <span className="cc-chip" style={{ background: P1 }}>
            P1 · {host}
          </span>
          <figcaption>
            <b>{f.name}</b>
            <i>{f.role}</i>
          </figcaption>
        </figure>
        <span className="cc-vs ccj-vs" aria-hidden="true">
          VS
        </span>
        <section className="ccj-panel" aria-labelledby="ccj-h">
          <img className="ccj-logo" src={asset('img/cc/logo.webp')} alt="Cerebral Combat" />
          <p className="cc-eyebrow">Friend match · on Weekend</p>
          <h1 id="ccj-h">
            {host} challenged you
          </h1>
          <form className="ccj-form" onSubmit={submit} noValidate>
            <label htmlFor="ccj-name">Your name</label>
            <input
              ref={input}
              id="ccj-name"
              value={name}
              onChange={(e) => onName(e.target.value)}
              placeholder={`e.g. ${DEFAULT_GUEST_NAME}`}
              maxLength={20}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="go"
              aria-invalid={touched && !valid}
              aria-describedby="ccj-err"
            />
            <p id="ccj-err" className="ccj-err" role="alert">
              {touched && !valid ? `Add a name so ${host} knows who’s fighting.` : ''}
            </p>
            <button type="submit" className={`cc-btn is-primary is-lg ${valid && !busy ? 'tap-hint' : ''}`} disabled={busy}>
              {busy ? 'Joining…' : 'Join the fight'}
            </button>
          </form>
          <p className="ccj-note">
            Plays right here in your browser. <b>No download.</b>
          </p>
          <p className="ccj-note">
            On a TV? Open Weekend and enter code <b>{ROOM_CODE}</b>
          </p>
        </section>
      </main>
    </div>
  );
}

/** Seat portrait from ModeStep/ReadySeats: bust in a seat-coloured frame. */
function Seat({ f, who, color, status, size = 104 }: { f: Fighter | null; who: string; color: string; status?: 'picking' | 'ready' | 'waiting'; size?: number }) {
  return (
    <figure className="cc-seat" style={{ '--seat': `${size}px`, '--seat-c': color } as CSSProperties}>
      <span className={`cc-seat-art ${f ? '' : 'is-mystery'}`}>{f ? <img src={bust(f)} alt="" /> : <b>?</b>}</span>
      <figcaption>
        <b>{f ? f.name : '???'}</b>
        <small style={{ color: color === P1 ? '#9cc0ff' : '#ff9aac' }}>{who}</small>
      </figcaption>
      {status === 'picking' && (
        <span className="cc-pill is-picking">
          <i className="cc-pulse is-red" /> Picking<span className="cc-ellipsis" />
        </span>
      )}
      {status === 'waiting' && <span className="cc-pill is-waiting">Not here yet</span>}
      {status === 'ready' && <span className="cc-pill is-ready">✓ Ready</span>}
    </figure>
  );
}

function Countdown({ from = 3, onDone }: { from?: number; onDone?: () => void }) {
  const [n, setN] = useState(from);
  useEffect(() => {
    if (n <= 0) {
      onDone?.();
      return;
    }
    const t = window.setTimeout(() => setN(n - 1), 900);
    return () => window.clearTimeout(t);
  }, [n, onDone]);
  return (
    <span className="cc-count" key={n} aria-live="polite">
      {n > 0 ? n : 'FIGHT!'}
    </span>
  );
}

// ── Phone (landscape) ──────────────────────────────────────────────────────

export type HostPhase = 'waiting' | 'invited' | 'picking' | 'ready';

/**
 * The Weekend party bar over a landscape game: 44px, see-through, and out of
 * the way. Tap anywhere on the game that isn't a control to show or hide it,
 * like a video player's chrome; the tab at the top centre does the same.
 */
export function PartyOverlay({
  seats,
  partyActive,
  onLeave,
  onAcceptInvite,
  onInvite,
  me = 'host',
  shown,
  onToggle,
  onExit,
  screen,
  onScreen,
}: {
  seats: BSeat[];
  me?: Who;
  shown: boolean;
  onToggle: () => void;
  onExit?: () => void;
  onInvite?: () => void;
  screen?: 'phone' | 'tv';
  onScreen?: () => void;
} & PartyControls) {
  return (
    <div className={`cc-party ${shown ? 'is-shown' : ''}`}>
      <div className="cc-party-glass" aria-hidden="true" />
      <div className="cc-party-bar" {...(shown ? {} : { inert: '' })}>
        <TopBar seats={seats} me={me} partyActive={partyActive} onLeave={onLeave} onAcceptInvite={onAcceptInvite} onInvite={onInvite} compact onExit={onExit} game={CC_GAME} screen={screen} onScreen={onScreen} />
      </div>
      <button type="button" className="cc-party-tab" aria-expanded={shown} aria-label={shown ? 'Hide party bar' : 'Show party bar'} onClick={onToggle}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d={shown ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
        </svg>
      </button>
    </div>
  );
}

function CCRemoteLobby({
  phase,
  onShare,
  shareHint,
  onSoloStart,
  picker = false,
  onTap,
  children,
}: {
  phase: HostPhase;
  onShare?: () => void;
  shareHint?: boolean;
  onSoloStart?: () => void;
  picker?: boolean;
  onTap?: (event: ReactMouseEvent) => void;
  children: ReactNode;
}) {
  const ready = phase === 'ready';
  const picking = phase === 'picking';
  const hint = picker && !ready
    ? 'Open the party menu to switch back to this phone and choose your fighter.'
    : picking || ready
      ? onShare ? 'Your friend is here. Pick your fighter on the TV with this pad.' : 'The match begins when both fighters are locked in.'
      : onSoloStart ? 'Warm up against the bot.' : 'Hit START when your crew has joined. Solo? You’ll take on the bot.';
  return (
    <div className="cc cc-remote" onClick={onTap}>
      <div className="cc-remote-art">
        <img className="cc-remote-key" src={asset('img/cc/lobby-keyart.webp')} alt="" />
        <img className="cc-remote-logo" src={CC_GAME.logo} alt={CC_GAME.name} />
      </div>
      <div className="cc-remote-panel">
        <p className={`cc-remote-status ${ready ? 'is-starting' : ''}`}>
          <i /> {ready ? 'Starting' : 'Connected · on the TV'}
        </p>
        <h1>{ready ? 'Fight!' : 'You’re in!'}</h1>
        <p className="cc-remote-sub">{hint}</p>
        {ready ? (
          <span className="cc-countwrap">
            <Countdown />
          </span>
        ) : (onShare || onSoloStart) && (
          <>
            <button type="button" className="cc-remote-start" tabIndex={onSoloStart ? undefined : -1} onClick={onSoloStart}>
              {onSoloStart ? 'Start vs bot' : 'Start'}
            </button>
            {onShare && <button type="button" className={`cc-remote-invite ${shareHint ? 'tap-hint' : ''}`} onClick={onShare}>
              {phase === 'waiting' ? 'Invite a friend online' : 'Invite again'}
            </button>}
          </>
        )}
      </div>
      {children}
    </div>
  );
}

export function CCPhoneLobby({
  me,
  who = 'host',
  desk = false,
  friend,
  phase,
  onShare,
  shareHint,
  seats,
  partySeats,
  partyActive,
  onLeave,
  onAcceptInvite,
  onExit,
  onSoloStart,
}: {
  me: string;
  who?: Who;
  desk?: boolean;
  friend: string | null;
  phase: HostPhase;
  onShare?: () => void;
  shareHint?: boolean;
  seats: BSeat[];
  partySeats: BSeat[];
  /** ✕ → Exit for everyone. */
  onExit?: () => void;
  /** Start the round against the bot from a solo party. */
  onSoloStart?: () => void;
} & PartyControls) {
  const mine = fighter(me) ?? DEFAULT_FIGHTER;
  const [barShown, setBarShown] = useState(true);
  // Tap-to-toggle: taps on controls, the bar itself and its dialogs don't count.
  const tapToggle = (e: ReactMouseEvent) => {
    if (desk || (e.target as HTMLElement).closest('button, a, input, .cc-party-bar, .bg-confirm, .bg-note')) return;
    setBarShown((v) => !v);
  };
  // Whose screen this phone plays on. 'tv': the fight moves to the TV and the
  // phone becomes the controller (apps/controller LobbyController).
  const [screen, setScreen] = useState<'phone' | 'tv'>('phone');
  const flip = () => setScreen((s) => (s === 'tv' ? 'phone' : 'tv'));
  const theirs = fighter(friend);
  const opponent = seats.find((seat) => seat.who !== who)?.name;
  const title = phase === 'ready' ? 'Both fighters ready!' : phase === 'picking' ? `${opponent ?? 'Friend'} is picking…` : onShare ? 'Invite a friend' : 'Choose a match';
  const status =
    phase === 'waiting'
      ? onShare ? 'Waiting for your friend · any phone, TV or computer' : 'Start a match against the bot.'
      : phase === 'invited'
        ? 'Invite sent · waiting for your friend to join'
        : phase === 'picking'
          ? 'The match begins when both fighters are locked in.'
          : 'Locked in. Get ready…';
  const overlay = <PartyOverlay seats={partySeats} me={who} partyActive={partyActive} onLeave={onLeave} onAcceptInvite={onAcceptInvite} onInvite={onShare} shown={barShown} onToggle={() => setBarShown((v) => !v)} onExit={onExit} screen={screen} onScreen={flip} />;
  if (!desk && screen === 'tv')
    return (
      <CCRemoteLobby phase={phase} onShare={onShare} shareHint={shareHint} onSoloStart={onSoloStart} onTap={tapToggle}>
        {overlay}
      </CCRemoteLobby>
    );
  return (
    <div className={`cc cc-phone ${desk ? 'cc-desktop-lobby' : ''} ${onShare ? '' : 'cc-party-lobby'}`} onClick={tapToggle}>
      {desk && <TopBar seats={partySeats} me={who} partyActive={partyActive} onLeave={onLeave} onAcceptInvite={onAcceptInvite} onInvite={onShare} desk onExit={onExit} game={CC_GAME} />}
      <header className="cc-top">
        <span className="cc-top-text">
          <span className="cc-eyebrow">
            {onSoloStart ? 'Solo match' : `Friend match · ${phase === 'picking' || phase === 'ready' ? 'Friend connected' : 'Waiting for friend'}`}
          </span>
          <h1>{title}</h1>
        </span>
      </header>

      <div className="cc-phone-body">
        <div className="cc-panel" style={{ borderColor: P1 }}>
          <img className="cc-panel-bg" src={stageImg(mine, 'panel')} alt="" />
          <img className="cc-panel-fig" src={stand(mine)} alt="" />
          <span className="cc-chip" style={{ background: P1 }}>
            Your fighter · saved
          </span>
          <span className="cc-panel-name">
            <b>{mine.name}</b>
            <i>{mine.role}</i>
          </span>
        </div>

        <div className="cc-versus">
          <span className="cc-vs">VS</span>
          <Seat
            f={theirs}
            who={opponent ?? (onSoloStart ? 'Bot' : 'Friend')}
            color={P2}
            status={phase === 'picking' ? 'picking' : phase === 'ready' ? 'ready' : onSoloStart ? undefined : 'waiting'}
            size={desk ? 196 : 128}
          />
        </div>
      </div>

      {!desk && overlay}

      <footer className="cc-actions">
        <p className="cc-status">
          <i className={`cc-pulse ${phase === 'ready' ? 'is-green' : ''}`} />
          {status}
        </p>
        {phase === 'ready' ? (
          <span className="cc-countwrap">
            <Countdown />
          </span>
        ) : (onShare || onSoloStart) && (
          <>
            <button type="button" className={`cc-btn ${onSoloStart ? 'is-primary tap-hint' : 'is-secondary'}`} tabIndex={onSoloStart ? undefined : -1} onClick={onSoloStart}>
              {onSoloStart ? 'Start vs bot' : 'Warm up vs bot'}
            </button>
            {onShare && <button type="button" className={`cc-btn is-primary ${shareHint ? 'tap-hint' : ''}`} onClick={onShare}>
              <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
                <path d="M8 11V1.5M4 5l4-4 4 4M2 8v8h12V8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {phase === 'waiting' ? 'Share invite' : 'Share again'}
            </button>}
          </>
        )}
      </footer>
    </div>
  );
}

// ── Browser (Safari on a Mac) ──────────────────────────────────────────────

function SidePanel({ f, seat, label, state, onEmpty, compact }: { f: Fighter | null; seat: 1 | 2; label: string; state: 'choosing' | 'locked'; onEmpty?: string; compact?: boolean }) {
  const color = seat === 1 ? P1 : P2;
  return (
    <section className={`ccw-side is-p${seat}`} style={{ '--seat-c': color } as CSSProperties} aria-label={`Player ${seat}: ${label}`}>
      <div className="ccw-side-top">
        <span className="cc-chip" style={{ background: color }}>
          P{seat} · {label}
        </span>
        <span className={`ccw-badge ${state === 'choosing' ? 'is-pulse' : ''}`}>{state === 'locked' ? 'Locked' : 'Choosing…'}</span>
      </div>
      {f ? (
        <>
          <div className="ccw-figure">
            <img className="ccw-figure-bg" src={stageImg(f, 'panel')} alt="" />
            <span className="ccw-band" />
            <span className="ccw-watermark" aria-hidden="true">
              {f.name}
            </span>
            <img key={f.id} className="ccw-figure-img" src={stand(f)} alt="" style={{ transform: seat === 2 ? 'scaleX(-1)' : undefined }} />
            {state === 'locked' && <span className="ccw-stamp">Locked</span>}
          </div>
          <dl className="ccw-sheet">
            <div className="ccw-sheet-name">
              <b>{f.name}</b>
              <span className="ccw-role" style={{ background: f.accent }}>
                {f.role}
              </span>
            </div>
            {!compact && (
              <>
                <div>
                  <dt>Name</dt>
                  <dd>{f.civilian}</dd>
                </div>
                <div>
                  <dt>Motto</dt>
                  <dd>{f.motto}</dd>
                </div>
                <div>
                  <dt>Home</dt>
                  <dd>{f.home}</dd>
                </div>
                <div>
                  <dt className="is-special">Special</dt>
                  <dd>{f.special}</dd>
                </div>
              </>
            )}
          </dl>
        </>
      ) : (
        <div className="ccw-empty">
          <span>P{seat}</span>
          <p>{onEmpty}</p>
        </div>
      )}
    </section>
  );
}

export function CCWebSelect({
  host,
  pick,
  locked,
  onPick,
  onLock,
  seats,
  partySeats,
  partyActive,
  onLeave,
  onAcceptInvite,
  onExit,
  me = 'guest',
  desk = true,
  challenge = true,
  round = 1,
}: {
  host: string;
  pick: string | null;
  locked: boolean;
  onPick: (id: string) => void;
  onLock: () => void;
  seats: BSeat[];
  partySeats: BSeat[];
  /** ✕ → Exit for everyone. */
  onExit?: () => void;
  me?: Who;
  desk?: boolean;
  /** Show the message from the original share-link challenge. */
  challenge?: boolean;
  round?: number;
} & PartyControls) {
  const hostF = fighter(host) ?? DEFAULT_FIGHTER;
  const mine = fighter(pick);
  const opponent = seats.find((seat) => seat.who !== me)?.name ?? HOST_NAME;
  const [hover, setHover] = useState<string | null>(null);
  const [intro, setIntro] = useState(true);
  const [screen, setScreen] = useState<'phone' | 'tv'>('phone');
  const flip = () => setScreen((s) => (s === 'phone' ? 'tv' : 'phone'));
  useEffect(() => {
    if (!challenge) return;
    const t = window.setTimeout(() => setIntro(false), 2200);
    return () => window.clearTimeout(t);
  }, [challenge]);
  const preview = locked ? mine : fighter(hover) ?? mine;
  const random = () => {
    const others = FIGHTERS.filter((f) => f.id !== pick);
    onPick(others[Math.floor(Math.random() * others.length)].id);
  };
  const bg = mine ?? hostF;
  const bar = <TopBar seats={partySeats} me={me} partyActive={partyActive} onLeave={onLeave} onAcceptInvite={onAcceptInvite} desk={desk} compact={!desk} onExit={onExit} game={CC_GAME} screen={screen} onScreen={desk ? undefined : flip} />;
  if (!desk && screen === 'tv') {
    return (
      <CCRemoteLobby phase={locked ? 'ready' : 'picking'} picker>
        <div className="cc-picker-remote-bar">{bar}</div>
      </CCRemoteLobby>
    );
  }

  return (
    <div className={`cc ccw ${desk ? '' : 'ccw-landscape'}`}>
      <img className="ccw-bg" src={stageImg(bg, 'blur')} alt="" />
      <div className="ccw-glow" />
      {challenge && intro && (
        <div className="ccw-intro" role="status">
          <span>{opponent} challenged you!</span>
        </div>
      )}
      {locked && mine && (
        <div className="ccw-vs" role="status">
          <div className="ccw-vs-band">Round {round} · {opponent} vs You</div>
          <div className="ccw-vs-row">
            <img src={stand(hostF)} alt={hostF.name} />
            <span className="cc-vs is-medal">VS</span>
            <img src={stand(mine)} alt={mine.name} style={{ transform: 'scaleX(-1)' }} />
          </div>
          <div className="ccw-vs-foot">
            <Countdown />
          </div>
        </div>
      )}
      {bar}
      <header className="ccw-head">
        <div>
          <p className="cc-eyebrow">{challenge ? 'Step 1 of 2 · Fighters' : `Round ${round} · Fighters`}</p>
          <h1>Choose your fighter</h1>
          <span className="ccw-sweep" />
        </div>
        <div className="ccw-pills">
          <span className="ccw-pill">
            <i style={{ background: P1 }}>P1</i> {opponent} · Locked
          </span>
          <span className="ccw-pill">
            <i style={{ background: P2 }}>P2</i> You · {locked ? 'Locked' : mine ? 'Choosing' : 'Picking'}
          </span>
        </div>
      </header>
      <div className="ccw-main">
        <SidePanel f={hostF} seat={1} label={opponent} state="locked" compact={!desk} />
        <div className="ccw-grid-wrap">
          <div className="ccw-grid" role="listbox" aria-label="Fighters">
            {FIGHTERS.map((f) => {
              const isHost = f.id === host;
              const isMine = f.id === pick;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="option"
                  aria-label={f.name}
                  aria-selected={isMine}
                  className={`ccw-tile ${isMine ? 'is-p2' : ''} ${isHost ? 'is-p1' : ''}`}
                  style={{ backgroundImage: `url(${stageImg(f, 'thumb')})` }}
                  onClick={() => !locked && onPick(f.id)}
                  onMouseEnter={() => setHover(f.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(f.id)}
                  onBlur={() => setHover(null)}
                  disabled={locked}
                >
                  <img src={bust(f)} alt="" loading="lazy" />
                  <span>{f.name}</span>
                  {isHost && <i className="ccw-cursor is-p1">P1</i>}
                  {isMine && <i className="ccw-cursor is-p2">P2</i>}
                </button>
              );
            })}
            <button type="button" className="ccw-tile is-random" onClick={random} disabled={locked}>
              <b>?</b>
              <span>Random</span>
            </button>
          </div>
          <div className="ccw-foot">
            <p>{mine ? `${mine.name} vs ${hostF.name}.` : `${desk ? 'Click' : 'Tap'} a fighter, then lock in.`}</p>
            <button type="button" className={`cc-btn is-primary is-lg ${mine && !locked ? 'tap-hint' : ''}`} onClick={onLock} disabled={!mine || locked}>
              Lock in
            </button>
          </div>
        </div>
        <SidePanel f={preview} seat={2} label="You" state={locked ? 'locked' : 'choosing'} onEmpty="Pick a fighter from the grid" compact={!desk} />
      </div>
    </div>
  );
}
