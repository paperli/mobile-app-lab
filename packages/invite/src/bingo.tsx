// Bingo, re-drawn from crucible-game-bingo. The shipped game is TV-first (the
// phone is a controller), so the mobile and desktop lobbies here are new
// layouts built from its tokens: stage blue, cream paper, brass buttons,
// Fredoka + Inter, the B-I-N-G-O column colours and the 10-colour seat palette.
//
// The lobby follows the Lobby Party Flow spec: Join is the ready signal (no
// Ready button), a connected phone still on the name step shows a Joining
// spinner and blocks Start, and every joined device has Sit Out, which
// goes back to the name step with the name kept.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { DEFAULT_GUEST_NAME, ROOM_CODE, asset, notReady, set as setStore, type BSeat, type Who } from './store';
import { EditProfile, InviteToParty, LeaveParty, PlayerProfile, Portrait, setProfile, useProfile, useProfiles, type ModalPlayer, type PartySheet } from './party-modals';

export const SEAT_COLORS = ['#7B6CFF', '#FF9F1C', '#1B9E5C', '#4C6EF5', '#9B5DE5', '#E8B44A', '#E86AA6', '#57C6D4', '#94C748', '#C84BD6'];
export const MAX_SEATS = 10;
/** A player's colour follows the person, not the seat, so it survives a Sit Out. */
const colorOf = (who: Who) => SEAT_COLORS[who === 'host' ? 0 : 1];
const COLS = [
  { l: 'B', c: '#E5484D' },
  { l: 'I', c: '#FF9F1C' },
  { l: 'N', c: '#1B9E5C' },
  { l: 'G', c: '#4C6EF5' },
  { l: 'O', c: '#9B5DE5' },
];

/** Deterministic card numbers so the preview never reshuffles between renders. */
function useCard(seed: number) {
  return useMemo(() => {
    let s = seed;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return COLS.map((_, ci) => {
      const pool = Array.from({ length: 15 }, (_, i) => ci * 15 + i + 1);
      const pick: number[] = [];
      while (pick.length < 5) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      return pick;
    });
  }, [seed]);
}

export function BingoCard({ seed = 7, size = 'phone' }: { seed?: number; size?: 'phone' | 'desk' }) {
  const cols = useCard(seed);
  return (
    <div className={`bg-card is-${size}`} aria-label="Your bingo card">
      {COLS.map((c) => (
        <span key={c.l} className="bg-card-head" style={{ background: c.c }}>
          {c.l}
        </span>
      ))}
      {Array.from({ length: 25 }, (_, i) => {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const free = i === 12;
        return (
          <span key={i} className={`bg-cell ${free ? 'is-free' : ''}`}>
            {free ? 'FREE' : cols[col][row]}
          </span>
        );
      })}
    </div>
  );
}

/** A player's circle: the avatar they picked in Edit Profile, else their initial on their colour. */
export function SeatDot({ name, who, size = 40, color }: { name: string; who: Who; size?: number; color?: string }) {
  const mine = useProfile(who);
  if (mine.character) return <Portrait character={mine.character} size={size} />;
  return (
    <span className="bg-dot" style={{ background: color ?? colorOf(who), width: size, height: size, fontSize: size * 0.48 } as CSSProperties}>
      {(mine.name ?? name)[0]}
    </span>
  );
}

const Crown = () => (
  <svg className="bg-crown" width="16" height="12" viewBox="0 0 16 12" aria-label="Host">
    <path d="M1 3.5 4.5 7 8 1l3.5 6L15 3.5 13.5 11h-11z" fill="#FFDA0A" stroke="#1c1b17" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** "Sam joined the game" pill that drops in just below the party bar for a few seconds. */
function JoinToast({ seats, me }: { seats: BSeat[]; me: Who }) {
  const [shown, setShown] = useState<BSeat | null>(null);
  const prev = useRef<Set<Who> | null>(null);
  useEffect(() => {
    const now = new Set(seats.filter((x) => x.state === 'joined').map((x) => x.who));
    const before = prev.current;
    prev.current = now;
    if (!before) return;
    const arrived = seats.find((x) => x.state === 'joined' && x.who !== me && !before.has(x.who));
    if (!arrived) return;
    setShown(arrived);
    const t = window.setTimeout(() => setShown(null), 3200);
    return () => window.clearTimeout(t);
  }, [seats, me]);
  return (
    <div className="bg-toast-live" role="status" aria-live="polite">
      {shown && (
        <div className="bg-toast" key={shown.who}>
          <SeatDot name={shown.name} who={shown.who} size={24} /> <b>{shown.name}</b> joined the game
        </div>
      )}
    </div>
  );
}

// ── Top bar: ✕ / ‹ / Weekend logo · mic · party circles (menu) ─────────────

const Icon = {
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  invite: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M19 8v6M16 11h6" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.2 3.6-7 8-7 1.3 0 2.5.2 3.6.7" />
      <path d="M17.5 21.5l.4-2.3 3.6-3.6a1.4 1.4 0 0 1 2 2l-3.6 3.6z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" />
      <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
    </>
  ),
  headset: (
    <>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="13.5" width="4" height="6" rx="1.6" />
      <rect x="17" y="13.5" width="4" height="6" rx="1.6" />
      <path d="M19 19.5c0 1.5-1.5 2.5-3.5 2.5h-1.5" />
      <rect x="11" y="20.6" width="3" height="2.8" rx="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  slash: <path d="M3.5 3.5l17 17" />,
  tv: (
    <>
      <rect x="2.5" y="4.5" width="19" height="12.5" rx="2" />
      <path d="M8 20.5h8M12 17v3.5" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  leave: (
    <>
      <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" />
      <path d="M14 8l4 4-4 4M18 12H9" />
    </>
  ),
};
const Svg = ({ d, size = 20 }: { d: JSX.Element; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

/** Joined players' circles, overlapped; the current player always sits on top. */
const MoreDots = () => (
  <span className="kit-party-more" aria-hidden="true">
    <svg viewBox="0 0 12 4" width="10" height="4">
      <circle cx="2" cy="2" r="1.3" fill="currentColor" />
      <circle cx="6" cy="2" r="1.3" fill="currentColor" />
      <circle cx="10" cy="2" r="1.3" fill="currentColor" />
    </svg>
  </span>
);

/**
 * On desktop (`desk`) every circle is its own button: hover shows the player's name,
 * click opens their profile; your own circle (with the ⋯ badge) and the +N chip
 * open the party menu. On the phone the stack is drawn inside one menu button.
 */
function PlayerStack({
  seats,
  me,
  size = 36,
  desk,
  menu,
  onMenu,
  onProfile,
}: {
  seats: BSeat[];
  me: Who;
  size?: number;
  desk?: boolean;
  menu?: boolean;
  onMenu?: () => void;
  onProfile?: (x: BSeat) => void;
}) {
  const joined = seats.filter((x) => x.state === 'joined');
  // One direction: the current player sits rightmost and fully shown; everyone
  // else lines up leftwards in join order, each tucked under its right neighbour.
  const row = [...joined.filter((x) => x.who !== me), ...joined.filter((x) => x.who === me)];
  const n = row.length;
  // Wide bars spread up to 6 circles; narrow bars stack up to 4. Past that, the
  // leftmost circles fold into a +N chip (one slot kept for the chip).
  const wideSlots = n <= STACK_WIDE_MAX ? n : STACK_WIDE_MAX - 1;
  const narrowSlots = n <= STACK_NARROW_MAX ? n : STACK_NARROW_MAX - 1;
  if (desk) {
    const chip = (cls: string, more: number) => (
      <button type="button" className={`kit-stack-more ${cls}`} aria-label={`${more} more in the party`} onClick={onMenu}>
        +{more}
      </button>
    );
    return (
      <span className="kit-stack">
        {n > STACK_WIDE_MAX && chip('is-wide', n - wideSlots)}
        {n > STACK_NARROW_MAX && chip('is-narrow', n - narrowSlots)}
        {row.map((x, i) => {
          const fromRight = n - 1 - i;
          const cls = `${fromRight >= wideSlots ? 'is-wide-hidden' : ''} ${fromRight >= narrowSlots ? 'is-narrow-hidden' : ''}`;
          const mine = x.who === me;
          return (
            <button
              key={x.who}
              type="button"
              className={`kit-stack-btn ${mine ? 'is-me' : ''} ${cls}`}
              style={{ zIndex: i + 1 }}
              aria-haspopup={mine ? 'menu' : 'dialog'}
              aria-expanded={mine ? !!menu : undefined}
              aria-label={mine ? `${x.name} (you): party menu` : `View ${x.name}’s profile`}
              onClick={mine ? onMenu : () => onProfile?.(x)}
            >
              <span className="kit-stack-dot" style={{ '--delay': `${i * 1.1}s` } as CSSProperties}>
                <SeatDot name={x.name} who={x.who} size={size} color={x.color} />
              </span>
              {mine && <MoreDots />}
              <span className="kit-tip" role="tooltip">
                {x.name}
                {mine && ' (you)'}
              </span>
            </button>
          );
        })}
      </span>
    );
  }
  return (
    <span className="kit-stack" aria-hidden="true">
      {n > STACK_WIDE_MAX && <span className="kit-stack-more is-wide">+{n - wideSlots}</span>}
      {n > STACK_NARROW_MAX && <span className="kit-stack-more is-narrow">+{n - narrowSlots}</span>}
      {row.map((x, i) => {
        const fromRight = n - 1 - i;
        const cls = `${fromRight >= wideSlots ? 'is-wide-hidden' : ''} ${fromRight >= narrowSlots ? 'is-narrow-hidden' : ''}`;
        return (
          <span key={x.who} className={`kit-stack-dot ${x.who === me ? 'is-me' : ''} ${cls}`} style={{ zIndex: i + 1, '--delay': `${i * 1.1}s` } as CSSProperties}>
            <SeatDot name={x.name} who={x.who} size={size} color={x.color} />
          </span>
        );
      })}
    </span>
  );
}

/** Fully revealed circles: spread across a wide bar, stacked on a narrow one. */
const STACK_WIDE_MAX = 6;
const STACK_NARROW_MAX = 4;

/** A 40px circle button in the arcade-mobile-controller style: black, 2px hairline, press-scale + ripple. */
function KitCircle({
  label,
  onPress,
  children,
  className = '',
  pressed,
  tip,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
  className?: string;
  pressed?: boolean;
  tip?: ReactNode;
}) {
  const [ripple, setRipple] = useState(0);
  return (
    <button
      type="button"
      className={`kit-circle ${className}`}
      aria-label={label}
      aria-pressed={pressed}
      onClick={() => {
        setRipple((n) => n + 1);
        onPress();
      }}
    >
      {children}
      {ripple > 0 && (
        <span className="kit-ripple-clip" key={ripple}>
          <span className="kit-ripple" />
        </span>
      )}
      {tip && (
        <span className="kit-tip" role="tooltip">
          {tip}
        </span>
      )}
    </button>
  );
}

/**
 * Simulated voice level for every mic that's on (prototype: no real audio).
 * A speech-like envelope (talk bursts of 0.6–2.5s with syllable flicker, then
 * 0.7–3s pauses) is written to `--level` (0–1) on each `.kit-mic.is-on`; CSS
 * turns it into a canary speaking ring. One shared rAF loop, counted by users.
 */
let voiceUsers = 0;
let voiceRaf = 0;
function voiceSim() {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  voiceUsers += 1;
  if (voiceUsers === 1) {
    let speaking = false;
    let until = 0;
    let nextSyllable = 0;
    let target = 0;
    let level = 0;
    const tick = (t: number) => {
      if (t > until) {
        speaking = !speaking;
        until = t + (speaking ? 600 + Math.random() * 1900 : 700 + Math.random() * 2300);
      }
      if (!speaking) target = 0;
      else if (t > nextSyllable) {
        target = 0.3 + Math.random() * 0.7;
        nextSyllable = t + 70 + Math.random() * 110;
      }
      level += (target - level) * (target > level ? 0.35 : 0.12); // fast attack, slow release
      const v = level < 0.01 ? '0' : level.toFixed(3);
      document.querySelectorAll<HTMLElement>('.kit-mic.is-on').forEach((el) => el.style.setProperty('--level', v));
      voiceRaf = requestAnimationFrame(tick);
    };
    voiceRaf = requestAnimationFrame(tick);
  }
  return () => {
    voiceUsers -= 1;
    if (voiceUsers === 0) cancelAnimationFrame(voiceRaf);
  };
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
/** Mic shortcut, Discord-style: ⌘⇧M on a Mac, Ctrl+Shift+M elsewhere. */
const MIC_KEYS = IS_MAC ? ['⌘', '⇧', 'M'] : ['Ctrl', 'Shift', 'M'];

export type BarMode = 'lobby' | 'game' | 'hub';

/**
 * The shared top bar (arcade-mobile-controller TopBar, 56px, circle buttons),
 * the same on phone and desktop:
 * left: ✕ in a game lobby (asks “Exit the game for everyone?”: it ends the game for
 * everyone and the party heads back to the hub), ‹ during gameplay, the
 * Weekend logo on the hub. Right: the mic toggle, then the party's circles,
 * which open a menu listing every player plus Invite to Party, Edit Profile,
 * Get Support and Leave Party. Desktop adds the game logo after ✕ / ‹, a hover tooltip
 * with the mic shortcut, and a dashed invite circle left of the party (tooltip:
 * Invite to Party). Every bar shows the circle when it has one player badge.
 */
export type PartyControls = {
  partyActive: boolean;
  onLeave?: () => void;
  onAcceptInvite?: () => void;
};

export function TopBar({
  seats,
  partyActive,
  onAcceptInvite,
  me,
  onInvite,
  onExit,
  onBack,
  onLeave,
  desk,
  mode = 'lobby',
  showBack = true,
  micOn = true,
  menuOpen = false,
  hotkey = !!desk,
  compact,
  game = { name: 'Bingo', logo: asset('img/bingo/logo.png') },
  screen,
  onScreen,
}: {
  seats: BSeat[];
  me: Who;
  onInvite?: () => void;
  onExit?: () => void;
  onBack?: () => void;
  desk?: boolean;
  mode?: BarMode;
  /** Only the current game host can return everyone to the lobby during a round. */
  showBack?: boolean;
  /** Starting mic state. */
  micOn?: boolean;
  /** Start with the party menu open (state previews). */
  menuOpen?: boolean;
  /** Listen for the mic shortcut on this page. */
  hotkey?: boolean;
  /** 44px bar with 32px circles (landscape phone games). */
  compact?: boolean;
  /** Game shown in the desktop bar and named in the leave dialog. */
  game?: { name: string; logo: string };
  /**
   * Whose screen this phone plays on: its own ('phone', the web game in the app's
   * web modal) or the TV ('tv', the phone is the controller). With onScreen, a
   * phone in a game gets a quiet switch in the party menu. Never on desktop or the hub.
   */
  screen?: 'phone' | 'tv';
  onScreen?: () => void;
} & PartyControls) {
  const [menu, setMenu] = useState(menuOpen);
  const [mic, setMic] = useState(micOn);
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // The party bar's modals (party-modals.tsx), inside this device.
  const [sheet, setSheet] = useState<PartySheet>(null);
  const edited = useProfiles();
  // Names and avatars follow Edit Profile.
  seats = seats
    .filter((seat) => partyActive || seat.who === me)
    .map((seat) => ({ ...seat, name: edited[seat.who]?.name ?? seat.name }));
  const asModal = (x: BSeat): ModalPlayer => ({ who: x.who, name: x.name, color: x.color ?? colorOf(x.who), character: edited[x.who]?.character });
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2200);
    return () => window.clearTimeout(t);
  }, [note]);
  useEffect(() => {
    if (!menu) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [menu]);
  // Close the menu on a press outside it. A preset-open menu (state previews) stays pinned.
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu || menuOpen) return;
    const down = (e: PointerEvent) => !moreRef.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [menu, menuOpen]);
  useEffect(() => (partyActive && mic ? voiceSim() : undefined), [partyActive, mic]);
  useEffect(() => {
    if (!partyActive || !hotkey) return;
    const k = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'm' || !e.shiftKey || !(IS_MAC ? e.metaKey : e.ctrlKey)) return;
      e.preventDefault();
      setMic((m) => !m);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [hotkey, partyActive]);
  const joined = seats.filter((x) => x.state === 'joined');
  const myName = seats.find((seat) => seat.who === me)?.name ?? 'You';
  const partyLabel = partyActive ? `Party: ${joined.length} ${joined.length === 1 ? 'player' : 'players'}` : 'No party';
  // Only the host's phone has the share flow in this prototype; elsewhere Invite copies the link.
  const invite = onInvite ?? (() => setSheet({ kind: 'invite' }));
  const pick = (fn: () => void) => () => {
    setMenu(false);
    fn();
  };
  const statusOf = (x: BSeat) => (x.state === 'joining' ? 'Joining…' : x.state === 'invited' ? 'Invited' : x.crown ? 'Host' : x.ready ? 'Ready' : 'Not ready');

  const lead =
    mode === 'hub' ? (
      <img className="kit-wordmark" src={asset('img/weekend-logo.svg')} alt="Weekend" />
    ) : mode === 'game' ? (
      showBack && (
        <KitCircle label="Back" onPress={onBack ?? (() => setNote('Back to the lobby'))}>
          <Svg d={Icon.back} size={compact ? 20 : 24} />
        </KitCircle>
      )
    ) : (
      <KitCircle label="Exit the game" onPress={() => setConfirm(true)}>
        <Svg d={Icon.close} size={compact ? 20 : 24} />
      </KitCircle>
    );
  const micTip = desk ? (
    <>
      {mic ? 'Mute' : 'Unmute'}
      <span className="kit-keys">
        {MIC_KEYS.map((k) => (
          <kbd key={k}>{k}</kbd>
        ))}
      </span>
    </>
  ) : undefined;

  const showInviteButton = joined.length === 1 || (desk && partyActive && seats.length < MAX_SEATS);
  const inviteButton = showInviteButton && (
    <button type="button" className="kit-invite-dot" aria-label="Invite to Party" onClick={pick(invite)}>
      <Svg d={Icon.invite} size={compact ? 16 : 18} />
      <span className="kit-tip" role="tooltip">Invite to Party</span>
    </button>
  );

  return (
    <>
      <header className={`kit-bar ${desk ? 'is-desk' : ''} ${compact ? 'is-compact' : ''} is-${mode}`}>
        <div className="kit-bar-start">
          {lead}
          {desk && mode !== 'hub' && <img className="kit-bar-logo" src={game.logo} alt={game.name} />}
        </div>
        <div className="kit-bar-end">
          {partyActive && <KitCircle label="Mic" pressed={mic} className={`kit-mic ${mic ? 'is-on' : 'is-off'}`} onPress={() => setMic((m) => !m)} tip={micTip}>
            <Svg d={mic ? Icon.headset : <>{Icon.headset}{Icon.slash}</>} size={compact ? 18 : 22} />
          </KitCircle>}
          <div className="kit-more" ref={moreRef}>
            {desk ? (
              <div className="kit-party is-split" role="group" aria-label={partyLabel}>
                {inviteButton}
                <PlayerStack
                  seats={seats}
                  me={me}
                  size={compact ? 28 : 36}
                  desk
                  menu={menu}
                  onMenu={() => setMenu((m) => !m)}
                  onProfile={(x) => setSheet({ kind: 'profile', who: x.who })}
                />
              </div>
            ) : (
              <>
                {inviteButton}
                <button
                  type="button"
                  className="kit-party"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  aria-label={partyActive ? partyLabel : `${myName} (you): party menu`}
                  onClick={() => setMenu((m) => !m)}
                >
                  <PlayerStack seats={seats} me={me} size={compact ? 28 : 36} />
                  <MoreDots />
                </button>
              </>
            )}
            {menu && (
              <>
                <div className="kit-menu" role="menu" aria-label={partyLabel}>
                  <ul className="kit-menu-players">
                    {seats.map((x) => (
                      <li key={x.who} className={x.state !== 'joined' ? 'is-pending' : ''}>
                        <button type="button" role="menuitem" aria-label={`${x.name}${x.who === me ? ' (you)' : ''}${partyActive ? `, ${statusOf(x)}` : ''}: view profile`} onClick={pick(() => setSheet({ kind: 'profile', who: x.who }))}>
                          <SeatDot name={x.name} who={x.who} size={32} color={x.color} />
                          <b>
                            {x.name}
                            {x.who === me && <i> (you)</i>}
                          </b>
                          {partyActive && <small className={x.ready ? 'is-ready' : ''}>{statusOf(x)}</small>}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <hr />
                  <button type="button" role="menuitem" autoFocus={!menuOpen} onClick={pick(invite)}>
                    <Svg d={Icon.invite} size={20} /> Invite to Party
                  </button>
                  <button type="button" role="menuitem" onClick={pick(() => setSheet({ kind: 'edit' }))}>
                    <Svg d={Icon.profile} size={20} /> Edit Profile
                  </button>
                  <button type="button" role="menuitem" onClick={pick(() => setNote('Opening Weekend Support…'))}>
                    <Svg d={Icon.help} size={20} /> Get Support
                  </button>
                  {!desk && mode !== 'hub' && onScreen && (
                    <button type="button" role="menuitem" onClick={pick(onScreen)}>
                      <Svg d={screen === 'tv' ? Icon.phone : Icon.tv} size={20} />
                      {screen === 'tv' ? 'Play on this phone' : 'I’m on TV'}
                    </button>
                  )}
                  {partyActive && onLeave && (
                    <>
                      <hr />
                      <button type="button" role="menuitem" className="is-danger" onClick={pick(() => setSheet({ kind: 'leave' }))}>
                        <Svg d={Icon.leave} size={20} /> Leave Party
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      {note && (
        <div className="bg-note" role="status">
          {note}
        </div>
      )}
      {sheet?.kind === 'profile' &&
        (() => {
          const x = seats.find((y) => y.who === sheet.who);
          return x ? <PlayerProfile p={asModal(x)} isYou={x.who === me} onEdit={() => setSheet({ kind: 'edit' })} onClose={() => setSheet(null)} /> : null;
        })()}
      {sheet?.kind === 'edit' &&
        (() => {
          const x = seats.find((y) => y.who === me);
          if (!x) return null;
          return (
            <EditProfile
              p={asModal(x)}
              onClose={() => setSheet(null)}
              onSave={({ name, character }) => {
                setProfile(me, { name, character });
                // The flows' own screens (rosters, invite text) read the store's names.
                if (me === 'host') setStore({ hostName: name });
                else if (me === 'guest') setStore({ guestName: name });
                setSheet(null);
                setNote('A fresh face for game night.');
              }}
            />
          );
        })()}
      {sheet?.kind === 'leave' && partyActive && onLeave && (
        <LeaveParty
          onClose={() => setSheet(null)}
          onLeave={() => {
            setSheet(null);
            onLeave();
          }}
        />
      )}
      {sheet?.kind === 'invite' && (
        <InviteToParty
          desk={desk}
          host={myName}
          image={asset(game.name === 'Cerebral Combat' ? 'img/cc/lobby-bg.webp' : 'img/bingo/tile.jpg')}
          onClose={() => setSheet(null)}
          onAccept={onAcceptInvite && (() => {
            setSheet(null);
            onAcceptInvite();
          })}
          onDone={(msg) => {
            setSheet(null);
            setNote(msg);
          }}
        />
      )}
      {confirm && (
        <ExitGameDialog game={game.name} onCancel={() => setConfirm(false)} onConfirm={() => {
          setConfirm(false);
          if (onExit) onExit();
          else setNote(`${game.name} ended for everyone`);
        }} />
      )}
    </>
  );
}

export function ExitGameDialog({ game, destination = 'hub', onCancel, onConfirm }: {
  game: string;
  destination?: 'hub' | 'lobby';
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const lobby = destination === 'lobby';
  const title = lobby ? 'End the game and return to the lobby?' : 'Exit the game for everyone?';
  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [onCancel]);

  return (
    <div className="bg-confirm" onClick={onCancel}>
      <div className="bg-confirm-card" role="alertdialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <h3>{title}</h3>
        <p>This ends {game} on every device. The whole party heads back to the {lobby ? 'game lobby' : 'hub'} together.</p>
        <div className="bg-confirm-actions">
          <button type="button" className="bg-danger" onClick={onConfirm}>{lobby ? 'End game and return' : 'Exit anyway'}</button>
          <button type="button" className="bg-stay" autoFocus onClick={onCancel}>Keep playing</button>
        </div>
      </div>
    </div>
  );
}

const plural = (n: number) => (n === 1 ? '1 player' : `${n} players`);

/**
 * The bottom of every joined lobby: the room host gets Start (disabled with a
 * live count while anyone is Joining); everyone else waits for the host. Leave
 * Party sits underneath on every joined device.
 */
function Dock({
  me,
  seats,
  started,
  onStart,
  onLeave,
  onReady,
  startHint,
  readyHint,
}: {
  me: Who;
  seats: BSeat[];
  started: boolean;
  onStart: () => void;
  onLeave: () => void;
  onReady: () => void;
  startHint?: boolean;
  readyHint?: boolean;
}) {
  const host = seats.find((x) => x.crown);
  const amHost = host?.who === me;
  const joining = seats.filter((x) => x.state === 'joining').length;
  const unready = notReady(seats);
  const blocked = joining + unready > 0;
  const iAmReady = !!seats.find((x) => x.who === me)?.ready;
  const [nudge, setNudge] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const leave = () => {
    if (leaving || started) return;
    setLeaving(true);
    // The real client switches screens on the server's broadcast; this stands in for the round trip.
    window.setTimeout(onLeave, 550);
  };
  const start = () => {
    if (started) return;
    if (blocked) {
      setNudge((n) => n + 1);
      navigator.vibrate?.([25, 15, 25]);
      return;
    }
    onStart();
  };
  return (
    <footer className="bg-dock">
      {amHost ? (
        <>
          <button type="button" className={`bg-primary ${blocked ? 'is-blocked' : ''} ${startHint && !blocked && !started ? 'tap-hint' : ''}`} aria-disabled={blocked || started} onClick={start}>
            Start game
          </button>
          <p className="bg-dock-caption" key={nudge} data-nudge={nudge > 0 || undefined} aria-live="polite">
            {joining > 0 ? (
              <>
                <span className="bg-wait is-sm" aria-hidden="true" /> Waiting for {plural(joining)} to join
              </>
            ) : unready > 0 ? (
              <>
                <span className="bg-wait is-sm" aria-hidden="true" /> Waiting for {plural(unready)} to get ready
              </>
            ) : seats.length > 1 ? (
              'Everyone’s ready'
            ) : (
              'Invite friends, or start solo'
            )}
          </p>
        </>
      ) : (
        <>
          <button
            type="button"
            className={`bg-primary bg-ready ${iAmReady ? 'is-on' : ''} ${readyHint && !iAmReady && !started ? 'tap-hint' : ''}`}
            aria-pressed={iAmReady}
            disabled={started}
            onClick={onReady}
          >
            {iAmReady ? (
              <>
                <span aria-hidden="true">✓</span> Ready
              </>
            ) : (
              'I’m Ready'
            )}
          </button>
          <p className="bg-dock-caption" aria-live="polite">
            {!iAmReady
              ? `${host?.name ?? 'The host'} can start once everyone’s ready`
              : joining + unready > 0
                ? `Waiting for ${joining + unready} more ${joining + unready === 1 ? 'player' : 'players'} · tap to undo`
                : `Waiting for ${host?.name ?? 'the host'} to start the game · tap to undo`}
          </p>
        </>
      )}
      <button type="button" className="bg-secondary" onClick={leave} disabled={started} aria-busy={leaving}>
        <svg className="bg-exit" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
        {leaving ? 'Sitting out…' : 'Sit Out'}
      </button>
    </footer>
  );
}

/** Brass "Starting in N" bar, the TV lobby's countdown, shown once the host presses Start. */
function StartingBar() {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (n <= 0) return;
    const t = window.setTimeout(() => setN(n - 1), 900);
    return () => window.clearTimeout(t);
  }, [n]);
  return (
    <div className="bg-starting" role="status">
      <div className="bg-starting-bar">
        {n > 0 ? (
          <>
            <span>Starting in</span>
            <b key={n}>{n}</b>
          </>
        ) : (
          <span className="bg-starting-go">First ball coming up!</span>
        )}
      </div>
    </div>
  );
}

const ReadyTick = () => (
  <span className="bg-ready-tick" aria-label="Ready">
    ✓
  </span>
);

function SeatChip({ seat, me }: { seat: BSeat; me: Who }) {
  if (seat.state === 'joining')
    return (
      <li className="bg-seat is-joining">
        <span className="bg-seat-ring">
          <span className="bg-wait" aria-hidden="true" />
        </span>
        <b>Joining</b>
      </li>
    );
  if (seat.state === 'invited')
    return (
      <li className="bg-seat is-invited">
        <span className="bg-seat-invite is-pending" aria-hidden="true">
          ✉
        </span>
        <b>Invited</b>
      </li>
    );
  return (
    <li className="bg-seat is-fresh">
      <span className="bg-seat-dot">
        <SeatDot name={seat.name} who={seat.who} size={44} />
        {seat.crown && <Crown />}
        {seat.ready && <ReadyTick />}
      </span>
      <b>{seat.who === me ? 'You' : seat.name}</b>
    </li>
  );
}

// ── Mobile lobby (Weekend app) ─────────────────────────────────────────────

export function BingoPhoneLobby({
  me,
  seats,
  partySeats,
  partyActive,
  onAcceptInvite,
  started,
  onInvite,
  inviteHint,
  onStart,
  startHint,
  onLeave,
  onSitOut,
  onExit,
  onReady,
  readyHint,
}: {
  me: Who;
  seats: BSeat[];
  partySeats: BSeat[];
  started: boolean;
  onInvite?: () => void;
  inviteHint?: boolean;
  onStart: () => void;
  startHint?: boolean;
  onSitOut: () => void;
  onExit: () => void;
  onReady: () => void;
  readyHint?: boolean;
} & PartyControls) {
  const [cards, setCards] = useState(1);
  // Whose screen this phone plays on. 'tv': the game moves to the TV and this
  // phone becomes Bingo's controller (crucible-game-bingo apps/controller, LobbyController).
  const [screen, setScreen] = useState<'phone' | 'tv'>('phone');
  const flip = () => setScreen((s) => (s === 'tv' ? 'phone' : 'tv'));
  const open = MAX_SEATS - seats.length;
  const shown = 4; // roster strip: four seats, then a +N chip for the rest
  const [copied, setCopied] = useState(false);
  return (
    <div className="bg-phone">
      <JoinToast seats={seats} me={me} />
      {started && <StartingBar />}
      <TopBar seats={partySeats} me={me} partyActive={partyActive} onAcceptInvite={onAcceptInvite} onInvite={onInvite} onExit={onExit} onLeave={onLeave} screen={screen} onScreen={flip} />
      {screen === 'tv' ? (
        <BingoRemote
          name={seats.find((x) => x.who === me)?.name ?? 'You'}
          cards={cards}
          setCards={setCards}
          started={started}
          onInvite={onInvite ?? (() => setCopied(true))}
          inviteHint={inviteHint}
        />
      ) : (
        <>
      <section className="bg-roster" aria-label="Players">
        <div className="bg-roster-top">
          <h2>Players</h2>
          <span>{open === 1 ? '1 seat open' : `${open} seats open`}</span>
        </div>
        <ul>
          {Array.from({ length: shown }, (_, i) => {
            const s = seats[i];
            if (s) return <SeatChip key={s.who} seat={s} me={me} />;
            return (
              <li key={i} className="bg-seat is-open">
                <span className="bg-seat-empty">{i + 1}</span>
                <b>Open</b>
              </li>
            );
          })}
          <li className="bg-seat is-more" aria-label={`${MAX_SEATS - shown} more seats`}>
            <span className="bg-seat-empty">+{MAX_SEATS - shown}</span>
            <b>More</b>
          </li>
        </ul>
        <button type="button" className={`bg-invite-btn ${inviteHint ? 'tap-hint' : ''}`} onClick={onInvite ?? (() => setCopied(true))}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
            <path d="M19 8v6M16 11h6" />
          </svg>
          Invite friends
        </button>
      </section>
      {copied && (
        <div className="bg-note" role="status" onAnimationEnd={() => window.setTimeout(() => setCopied(false), 1900)}>
          Invite link copied
        </div>
      )}

      <section className="bg-mycard">
        <div className="bg-mycard-stack" data-cards={cards}>
          {Array.from({ length: cards - 1 }, (_, n) => (
            <span key={n} className="bg-card-back" style={{ transform: `rotate(${(n + 1) * 2}deg) translateY(${-(n + 1) * 7}px)` }} />
          ))}
          <BingoCard seed={me === 'host' ? 3 : 4} />
        </div>
        <div className="bg-stepper" aria-label="Number of cards">
          <button type="button" onClick={() => setCards((c) => Math.max(1, c - 1))} disabled={cards === 1 || started} aria-label="One fewer card">
            −
          </button>
          <b>{cards === 1 ? '1 card' : `${cards} cards`}</b>
          <button type="button" onClick={() => setCards((c) => Math.min(4, c + 1))} disabled={cards === 4 || started} aria-label="One more card">
            +
          </button>
        </div>
      </section>
        </>
      )}

      <Dock me={me} seats={seats} started={started} onStart={onStart} onLeave={onSitOut} onReady={onReady} readyHint={readyHint} startHint={startHint} />
    </div>
  );
}

/**
 * Bingo's phone controller while the game plays on the TV: the lobby step of
 * crucible-game-bingo's LobbyController (dealt-in name, blurred card fan, card
 * stepper, the "It's more fun playing together" invite card). The calls, the
 * board and the other players are on the TV now; the Dock below stays.
 */
function BingoRemote({
  name,
  cards,
  setCards,
  started,
  onInvite,
  inviteHint,
}: {
  name: string;
  cards: number;
  setCards: (fn: (c: number) => number) => void;
  started: boolean;
  onInvite: () => void;
  inviteHint?: boolean;
}) {
  return (
    <section className="bgr" aria-label="Bingo controller">
      <p className="bgr-tv">
        <Svg d={Icon.tv} size={16} /> Playing on the TV
      </p>
      <p className="bgr-eyebrow">You’re dealt in as</p>
      <div className="bgr-name">
        <b>{name}</b>
        <span className="bgr-reroll" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />
          </svg>
        </span>
      </div>
      <div className="bgr-fan" aria-hidden="true">
        {Array.from({ length: cards - 1 }, (_, n) => (
          <span key={n} className="bg-card-back" style={{ transform: `rotate(${(n + 1) * 2}deg) translateY(${-(n + 1) * 7}px)` }} />
        ))}
        <BingoCard seed={5} />
      </div>
      <div className="bg-stepper bgr-stepper" aria-label="Number of cards">
        <button type="button" onClick={() => setCards((c) => Math.max(1, c - 1))} disabled={cards === 1 || started} aria-label="One fewer card">
          −
        </button>
        <b>{cards === 1 ? '1 card' : `${cards} cards`}</b>
        <button type="button" onClick={() => setCards((c) => Math.min(4, c + 1))} disabled={cards === 4 || started} aria-label="One more card">
          +
        </button>
      </div>
      <div className="bgr-invite">
        <span className="bgr-invite-icon">
          <Svg d={Icon.invite} size={20} />
        </span>
        <span className="bgr-invite-copy">
          It’s more fun
          <i>playing together.</i>
        </span>
        <button type="button" className={`bgr-invite-btn ${inviteHint ? 'tap-hint' : ''}`} onClick={onInvite}>
          Invite
        </button>
      </div>
    </section>
  );
}

// ── Player setup: the name step (web on phone/desktop, or in the Weekend app) ─

export function BingoJoinPage({
  device,
  host,
  name,
  onName,
  onJoin,
  focus,
  seats,
}: {
  /** phone/desktop: the invite web page. app: the in-app name step after Sit Out. */
  device: 'phone' | 'desktop' | 'app';
  host: string;
  name: string;
  onName: (v: string) => void;
  onJoin: () => void;
  /** Back from the lobby via Sit Out: focus the kept name. */
  focus?: boolean;
  seats?: BSeat[];
}) {
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const joinTimer = useRef<number>();
  const valid = name.trim().length > 0;
  useEffect(() => () => window.clearTimeout(joinTimer.current), []);
  useEffect(() => {
    if (!focus) return;
    const el = input.current;
    el?.focus({ preventScroll: true });
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [focus]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid || busy) return;
    setBusy(true);
    joinTimer.current = window.setTimeout(onJoin, device === 'phone' ? 500 : 700);
  };
  const id = `jp-name-${device}`;
  return (
    <div className={`jp is-${device}`}>
      <div className="jp-art" aria-hidden="true">
        <img src={asset('img/bingo/stage-set-clear.webp')} alt="" />
      </div>
      <header className="jp-top">
        {device === 'app' ? (
          <span className="bg-code">
            <small>Room</small> {ROOM_CODE}
          </span>
        ) : device === 'phone' ? (
          <img src={asset('img/weekend-logo.svg')} alt="Weekend" />
        ) : null}
      </header>
      <main className="jp-main">
        <div className="jp-panel">
          <img className="jp-logo" src={asset('img/bingo/logo.png')} alt="Bingo" />
          <p className="jp-from">
            <SeatDot name={host} who="host" size={28} />
            <span>
              {focus ? (
                <>You’re spectating</>
              ) : (
                <>
                  <b>{host}</b> invited you to play
                </>
              )}
            </span>
          </p>
          {seats && (
            <ul className="jp-seats" aria-label="Players in the room">
              {seats.map((x) =>
                x.state === 'joined' ? (
                  <li key={x.who} style={{ background: colorOf(x.who) }} title={x.name}>
                    {x.name[0]}
                  </li>
                ) : (
                  <li key={x.who} className="is-you" title="You, joining">
                    <span className="bg-wait is-sm" aria-hidden="true" />
                  </li>
                )
              )}
              <li className="is-more">+{MAX_SEATS - seats.length}</li>
            </ul>
          )}
          <form className="jp-form" onSubmit={submit} noValidate>
            <label htmlFor={id}>Your name</label>
            <input
              ref={input}
              id={id}
              value={name}
              onChange={(e) => onName(e.target.value)}
              placeholder={`e.g. ${DEFAULT_GUEST_NAME}`}
              maxLength={20}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="go"
              aria-invalid={touched && !valid}
              aria-describedby={`jp-err-${device}`}
            />
            <p id={`jp-err-${device}`} className="jp-err" role="alert">
              {touched && !valid ? 'Add a name so the others know who’s playing.' : ''}
            </p>
            <button type="submit" className={`bg-primary ${valid && !busy ? 'tap-hint' : ''}`} disabled={busy}>
              {busy ? <span className="jp-spin" aria-label="Joining" /> : 'Join game'}
            </button>
            <p className="jp-next">
              {device === 'phone' ? (
                <>
                  Next you’ll get the free <b>Weekend</b> app, then you’re in.
                </>
              ) : device === 'desktop' ? (
                <>
                  Plays right here in your browser. <b>No download.</b>
                </>
              ) : (
                <>Your seat shows as Joining until you press Join.</>
              )}
            </p>
          </form>
        </div>
        {device !== 'app' && (
          <p className="jp-tv">
            On a TV? Open Weekend and enter code <b>{ROOM_CODE}</b>
          </p>
        )}
      </main>
    </div>
  );
}

// ── Desktop lobby (browser) ────────────────────────────────────────────────

export function BingoDesktopLobby({
  me,
  seats,
  partySeats,
  partyActive,
  onAcceptInvite,
  started,
  onStart,
  onLeave,
  onSitOut,
  onExit,
  onReady,
  readyHint,
  startHint,
}: {
  me: Who;
  seats: BSeat[];
  partySeats: BSeat[];
  started: boolean;
  onStart: () => void;
  onSitOut: () => void;
  onExit: () => void;
  onReady: () => void;
  readyHint?: boolean;
  startHint?: boolean;
} & PartyControls) {
  const [cards, setCards] = useState(1);
  const open = MAX_SEATS - seats.length;
  const mine = seats.find((x) => x.who === me)!;
  return (
    <div className="bgd">
      <img className="bgd-bg" src={asset('img/bingo/stage-set-clear.webp')} alt="" />
      {started && <StartingBar />}
      <TopBar seats={partySeats} me={me} partyActive={partyActive} onAcceptInvite={onAcceptInvite} onExit={onExit} onLeave={onLeave} desk />
      <div className="bgd-body">
        <section className="bgd-me" aria-label="Your seat">
          <p className="bgd-eyebrow">You’re playing as</p>
          <p className="bgd-name">
            <SeatDot name={mine.name} who={me} size={36} /> {mine.name}
          </p>
          <div className="bg-mycard-stack" data-cards={cards}>
            {Array.from({ length: cards - 1 }, (_, n) => (
              <span key={n} className="bg-card-back" style={{ transform: `rotate(${(n + 1) * 2}deg) translateY(${-(n + 1) * 7}px)` }} />
            ))}
            <BingoCard seed={me === 'host' ? 3 : 4} size="desk" />
          </div>
          <div className="bg-stepper">
            <button type="button" onClick={() => setCards((c) => Math.max(1, c - 1))} disabled={cards === 1 || started} aria-label="One fewer card">
              −
            </button>
            <b>{cards === 1 ? '1 card' : `${cards} cards`}</b>
            <button type="button" onClick={() => setCards((c) => Math.min(4, c + 1))} disabled={cards === 4 || started} aria-label="One more card">
              +
            </button>
          </div>
          <Dock me={me} seats={seats} started={started} onStart={onStart} onLeave={onSitOut} onReady={onReady} readyHint={readyHint} startHint={startHint} />
        </section>
        <section className="bgd-roster" aria-label="Players">
          <h2>{open === 1 ? '1 seat open' : `${open} seats open`}</h2>
          <ul>
            {Array.from({ length: MAX_SEATS }, (_, i) => {
              const s = seats[i];
              if (!s)
                return (
                  <li key={i} className="bgd-seat is-open">
                    <span className="bg-seat-empty">{i + 1}</span>
                    <b>Open</b>
                  </li>
                );
              if (s.state !== 'joined')
                return (
                  <li key={s.who} className="bgd-seat is-joining">
                    <span className="bg-seat-ring">
                      <span className="bg-wait" aria-hidden="true" />
                    </span>
                    <b>{s.state === 'joining' ? 'Joining' : 'Invited'}</b>
                  </li>
                );
              return (
                <li key={s.who} className={`bgd-seat is-fresh ${s.who === me ? 'is-me' : ''}`}>
                  <span className="bg-seat-dot">
                    <SeatDot name={s.name} who={s.who} size={44} />
                    {s.crown && <Crown />}
                    {s.ready && <ReadyTick />}
                  </span>
                  <span>
                    <b>{s.name}</b>
                    <small>{[s.who === me && 'You', s.crown ? 'Host' : s.ready ? 'Ready' : 'Not ready'].filter(Boolean).join(' · ')}</small>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="bgd-sign">The host starts the game when everyone’s in.</p>
        </section>
      </div>
    </div>
  );
}

/** "Weekend is opening the game" splash between App Store Open and the lobby. */
export function WeekendLaunch({ host, clip, onDone }: { host: string; clip?: boolean; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 1900);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <div className="wk-launch">
      <img src={asset('img/weekend-app-icon.webp')} alt="" />
      <p>
        Joining {host}’s game
        <span className="wk-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </p>
      <img className="wk-launch-game" src={asset('img/bingo/logo.png')} alt="Bingo" />
      {clip && <small className="wk-launch-clip">Weekend App Clip</small>}
    </div>
  );
}
