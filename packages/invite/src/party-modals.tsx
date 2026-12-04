// The party bar's modals, ported from the party-presence hub (sites/party-presence:
// player-profile.js, app.js editPlayer / confirmAction, invite-share.js) so every
// party bar in these flows behaves like the hubs: a player's circle or menu row opens
// their profile, Edit Profile opens the avatar editor, Invite to Party opens the share
// sheet (phone) or popover (desktop), Leave Party asks first. Everything opens inside
// the device it was pressed on, never over the whole window.
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AVATAR_GROUPS, CHARACTERS, type PartyCharacter } from './party-avatars';
import { ShareSheet } from './os';
import { asset, type Who } from './store';
import '../../../sites/party-presence/dist/party-confirm.css';

/* ── Profiles: what a player picked in Edit Profile, per device seat ─────────── */

export interface Profile {
  name?: string;
  character?: string;
}
let profiles: Partial<Record<string, Profile>> = {};
const listeners = new Set<() => void>();
export function setProfile(who: Who, patch: Profile) {
  profiles = { ...profiles, [who]: { ...profiles[who], ...patch } };
  listeners.forEach((l) => l());
}
export function resetProfiles() {
  profiles = {};
  listeners.forEach((listener) => listener());
}
export function useProfile(who: Who): Profile {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => profiles[who] ?? NONE,
  );
}
const NONE: Profile = {};
/** Every edited profile, for components that show many players. */
export function useProfiles(): Partial<Record<string, Profile>> {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => profiles,
  );
}

const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
export const characterOf = (id?: string): PartyCharacter | undefined => (id ? byId.get(id) : undefined);

/** A character portrait, framed the same way as the hubs (avatar-bank.js imageStyle). */
export function Portrait({ character, size, ring }: { character: string; size: number; ring?: boolean }) {
  const c = characterOf(character) ?? CHARACTERS[0];
  return (
    <span className={`pm-portrait ${ring ? 'is-ring' : ''}`} style={{ width: size, height: size }}>
      <img
        src={asset(`img/party/portraits/${c.id}.webp`)}
        alt=""
        width={384}
        height={384}
        style={{ objectPosition: c.position ?? '50% 50%', transform: `translate(0,${c.y ?? 0}%) scale(${c.scale ?? 1})`, transformOrigin: c.origin ?? '50% 50%' }}
      />
    </span>
  );
}

/* ── The modal shell: scrim + card inside the device frame ──────────────────── */

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="m5 5 10 10M15 5 5 15" />
  </svg>
);

function Shell({ label, wide, onClose, children, className = '', confirm = false, descriptionId }: {
  label: string;
  wide?: 'profile' | 'editor';
  onClose: () => void;
  children: ReactNode;
  className?: string;
  confirm?: boolean;
  descriptionId?: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), onClose());
    window.addEventListener('keydown', k, true);
    const initialFocus = card.current?.querySelector<HTMLElement>(
      confirm ? '[data-party-confirm-cancel]' : '[autofocus], input, button'
    );
    initialFocus?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', k, true);
  }, [confirm, onClose]);
  return (
    <div className={confirm ? 'pm pm--confirm' : 'pm'} onClick={onClose}>
      <div
        ref={card}
        className={confirm ? 'party-confirm' : `pm-card ${wide ? `is-${wide}` : ''} ${className}`}
        role={confirm ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-label={label}
        aria-describedby={descriptionId}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function Heading({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="pm-top">
      <h2>{title}</h2>
      <button type="button" className="pm-x" aria-label="Close dialog" onClick={onClose}>
        <CloseIcon />
      </button>
    </div>
  );
}

/* ── Player profile (player-profile.js) ─────────────────────────────────────── */

const GAMES = [
  { id: 'jeopardy', name: 'Jeopardy!', meta: 'Trivia' },
  { id: 'song-quiz', name: 'Song Quiz', meta: 'Music' },
  { id: 'wheel-of-fortune', name: 'Wheel of Fortune', meta: 'Word games' },
  { id: 'bingo', name: 'Bingo', meta: 'Party' },
  { id: 'guess-the-emoji', name: 'Guess the Emoji', meta: 'Party' },
  { id: 'sketchy-af', name: 'Sketchy AF', meta: 'Drawing' },
  { id: 'wits-end', name: 'Wit’s End', meta: 'Trivia' },
  { id: 'spot-on', name: 'Spot On', meta: 'Geography' },
  { id: 'bffs', name: 'BFF', meta: 'Party' },
  { id: 'weekend-pool', name: 'Weekend Pool', meta: 'Sports' },
  { id: 'the-price-is-right', name: 'The Price Is Right', meta: 'Game shows' },
];
const tile = (id: string) => asset(`img/party/tiles/${id}.webp`);

function seedFor(value: string) {
  let seed = 2166136261;
  for (const ch of value) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return seed >>> 0;
}
function shuffled<T>(items: T[], seed: number) {
  const out = items.slice();
  let v = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    v ^= v << 13;
    v ^= v >>> 17;
    v ^= v << 5;
    const j = (v >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface ModalPlayer {
  who: Who;
  name: string;
  color: string;
  character?: string;
}

/** A big avatar: the portrait when one is picked, else the initial on the player's colour. */
function BigAvatar({ p, size }: { p: ModalPlayer; size: number }) {
  return p.character ? (
    <Portrait character={p.character} size={size} ring />
  ) : (
    <span className="pm-initial" style={{ width: size, height: size, background: p.color, fontSize: size * 0.46 }}>
      {p.name[0]}
    </span>
  );
}

export function PlayerProfile({ p, isYou, onEdit, onClose }: { p: ModalPlayer; isYou: boolean; onEdit: () => void; onClose: () => void }) {
  const data = useMemo(() => {
    const seed = seedFor(p.who + p.name);
    const lib = shuffled(GAMES, seed);
    const total = 28 + (seed % 89);
    return {
      fav: lib.slice(0, 3),
      recent: lib.slice(3, 6),
      total,
      wins: 4 + Math.floor(total * (0.22 + (seed % 17) / 100)),
      nights: 6 + ((seed >>> 9) % 23),
      rounds: [0, 1, 2].map((i) => 2 + ((seed >>> (i * 5)) % 5)),
    };
  }, [p.who, p.name]);
  const c = characterOf(p.character);
  const shares = [0.39, 0.27, 0.18];
  const times = ['2 hours ago', 'Yesterday', '3 days ago'];
  return (
    <Shell label={`${p.name}’s profile`} wide="profile" onClose={onClose}>
      <div className="pm-body pp">
        <div className="pp-top">
          <button type="button" className="pm-x" aria-label="Close player profile" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <header className="pp-identity">
          <BigAvatar p={p} size={88} />
          <div className="pp-person">
            <h2>{p.name}</h2>
            <p className="pp-character">
              {c ? (
                <>
                  {c.name} <span aria-hidden="true">·</span> {c.game}
                </>
              ) : (
                'Weekend player'
              )}
            </p>
            {isYou && (
              <button type="button" className="pp-edit-button" onClick={onEdit}>
                <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m12.8 3.4 3.8 3.8M3.5 16.5l4.7-.9L17 6.8a1.6 1.6 0 0 0 0-2.3L15.5 3a1.6 1.6 0 0 0-2.3 0l-8.8 8.8-.9 4.7Z" />
                </svg>
                Edit profile
              </button>
            )}
          </div>
        </header>
        <dl className="pp-stats" aria-label="Sample player statistics">
          <div>
            <dt>Games played</dt>
            <dd>{data.total}</dd>
          </div>
          <div>
            <dt>Wins</dt>
            <dd>{data.wins}</dd>
          </div>
          <div>
            <dt>Party nights</dt>
            <dd>{data.nights}</dd>
          </div>
        </dl>
        <section className="pp-section">
          <div className="pp-section-heading">
            <h3>Most played</h3>
            <span>Room favorites</span>
          </div>
          <ul className="pp-favorite-games">
            {data.fav.map((g, i) => (
              <li key={g.id} className="pp-game-card">
                <img src={tile(g.id)} alt={`${g.name} game artwork`} width={800} height={450} />
                <div className="pp-game-copy">
                  <h4>{g.name}</h4>
                  <p>{Math.max(2, Math.floor(data.total * shares[i]))} plays</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="pp-section">
          <div className="pp-section-heading">
            <h3>Recently played</h3>
          </div>
          <ul className="pp-recent-games">
            {data.recent.map((g, i) => (
              <li key={g.id} className="pp-recent-row">
                <img src={tile(g.id)} alt={`${g.name} game artwork`} width={800} height={450} />
                <div className="pp-recent-copy">
                  <h4>{g.name}</h4>
                  <p>
                    {g.meta} <span aria-hidden="true">·</span> {data.rounds[i]} rounds played
                  </p>
                </div>
                <span className="pp-play-time">{times[i]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Shell>
  );
}

/* ── Edit profile (app.js editPlayer + characterGrid) ───────────────────────── */

export function EditProfile({ p, onSave, onClose }: { p: ModalPlayer; onSave: (next: { name: string; character?: string }) => void; onClose: () => void }) {
  const [name, setName] = useState(p.name);
  const [character, setCharacter] = useState(p.character);
  const [group, setGroup] = useState<string>(characterOf(p.character)?.group ?? AVATAR_GROUPS[0].id);
  const [error, setError] = useState(false);
  const choices = CHARACTERS.filter((c) => c.group === group);
  const save = () => {
    const n = name.trim();
    if (!n) {
      setError(true);
      return;
    }
    onSave({ name: n, character });
  };
  const preview: ModalPlayer = { ...p, name: name.trim() || 'Your name', character };
  return (
    <Shell label="Edit Profile" wide="editor" onClose={onClose} className="pm-editor">
      <div className="pm-body">
        <Heading title="Edit Profile" onClose={onClose} />
        <div className="pm-preview">
          <BigAvatar p={preview} size={64} />
          <span>
            <strong>{preview.name}</strong>
            <small>Your Weekend identity</small>
          </span>
        </div>
        <label className="pm-label" htmlFor="pm-name">
          Player name
        </label>
        <input
          id="pm-name"
          className={`pm-input ${error ? 'is-error' : ''}`}
          maxLength={20}
          value={name}
          autoComplete="off"
          placeholder="Your player name"
          onChange={(e) => {
            setName(e.target.value);
            setError(false);
          }}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        {error && <p className="pm-error">Give your player a name first.</p>}
        <span className="pm-label">Choose your avatar</span>
        <div className="pm-bank">
          <div className="pm-collections" role="group" aria-label="Avatar collections">
            {AVATAR_GROUPS.map((g) => (
              <button key={g.id} type="button" className={`pm-collection ${g.id === group ? 'is-active' : ''}`} aria-pressed={g.id === group} onClick={() => setGroup(g.id)}>
                {g.short}
              </button>
            ))}
          </div>
          <div className="pm-grid" role="group" aria-label={`Choose an avatar from ${AVATAR_GROUPS.find((g) => g.id === group)?.name}`}>
            {choices.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pm-option ${c.id === character ? 'is-selected' : ''}`}
                aria-pressed={c.id === character}
                aria-label={`${c.name} from ${c.game}`}
                onClick={() => setCharacter(c.id)}
              >
                <Portrait character={c.id} size={60} />
                <span className="pm-check" aria-hidden="true">
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m2.5 6.2 2.4 2.3 4.6-5" />
                  </svg>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="pm-buttons is-start">
          <button type="button" className="pm-primary is-fit" onClick={save}>
            Save changes
          </button>
        </div>
      </div>
    </Shell>
  );
}

/* ── Leave party (Arcade Web PartyConfirm) ─────────────────────────────────── */

export function LeaveParty({ onLeave, onClose }: { onLeave: () => void; onClose: () => void }) {
  const descriptionId = useId();
  return (
    <Shell confirm label="Leave party?" descriptionId={descriptionId} onClose={onClose}>
      <div className="party-confirm__surface">
        <div className="party-confirm__heading">
          <h2 className="party-confirm__title">Leave party?</h2>
          <button type="button" className="party-confirm__close" aria-label="Close dialog" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="party-confirm__divider" aria-hidden="true" />
        <p className="party-confirm__description" id={descriptionId}>
          You’ll leave this party and stay signed in. You can join again anytime.
        </p>
        <div className="party-confirm__actions">
          <button type="button" className="party-confirm__button" data-variant="secondary" data-party-confirm-cancel onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="party-confirm__button" data-variant="danger" onClick={onLeave}>
            Leave Party
          </button>
        </div>
      </div>
    </Shell>
  );
}

/* ── Invite to Party (invite-share.js) ──────────────────────────────────────── */

const PARTY_CODE = '482 913';
const PARTY_URL = 'weekend.com/party/482913';

const svg = (d: ReactNode, size = 18) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const ICON = {
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a1 1 0 0 1 1-1h10" />
    </>
  ),
  msg: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  share: (
    <>
      <path d="M12 15V3m-4 4 4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </>
  ),
};

/**
 * Phone: the iOS share sheet (the same one the game invite uses). Desktop: a popover
 * under the party with the link preview, the link, and the room code.
 */
export function InviteToParty({ desk, host, image, onDone, onClose, onAccept }: {
  desk?: boolean;
  host: string;
  image: string;
  onDone: (msg: string) => void;
  onClose: () => void;
  onAccept?: () => void;
}) {
  const link = { image, title: `${host} saved you a spot in the party`, url: PARTY_URL };
  const copy = () => {
    navigator.clipboard?.writeText(`https://${PARTY_URL}`).catch(() => {});
    onDone('Party link copied');
  };
  useEffect(() => {
    if (!desk) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), onClose());
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [desk, onClose]);
  if (!desk) return <ShareSheet link={link} hint={false} onMessages={() => onDone('Opening Messages…')} onClose={onClose} onAccept={onAccept} />;
  return (
    <>
      <div className="pm-pop-catch" onClick={onClose} />
      <div className="pm-pop" role="dialog" aria-label="Invite to Party">
        <div className="pm-pop-top">
          <h3>Invite to Party</h3>
          <button type="button" className="pm-x" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="pm-pop-card">
          <img src={image} alt="" />
          <div>
            <b>{link.title}</b>
            <small>{PARTY_URL}</small>
          </div>
        </div>
        <div className="pm-pop-link">
          <input value={`https://${PARTY_URL}`} readOnly aria-label="Party invite link" />
          <button type="button" className="pm-pop-copy" autoFocus onClick={copy}>
            {svg(ICON.copy)}Copy link
          </button>
        </div>
        <div className="pm-pop-targets">
          <button type="button" onClick={() => onDone('Opening Messages…')}>
            {svg(ICON.msg)}Messages
          </button>
          <button type="button" onClick={() => onDone('Opening Mail…')}>
            {svg(ICON.mail)}Mail
          </button>
          <button type="button" onClick={copy}>
            {svg(ICON.share)}More
          </button>
        </div>
        {onAccept && (
          <button type="button" className="pm-pop-copy pm-pop-accept" onClick={onAccept}>Simulate invite acceptance</button>
        )}
        <p className="pm-pop-code">
          Or join at <b>weekend.com/party</b> with code <b>{PARTY_CODE}</b>
        </p>
      </div>
    </>
  );
}

export type PartySheet = { kind: 'profile'; who: Who } | { kind: 'edit' } | { kind: 'leave' } | { kind: 'invite' } | null;
