// Operating-system mocks around the game: the iOS share sheet, Messages on
// iPhone and Mac, Safari on both, and the App Store. Light-mode system styling,
// drawn from the iOS 18 / macOS 15 look rather than any real screenshot.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asset } from './store';

export interface LinkPreview {
  image: string;
  title: string;
  url: string;
}

const nowTime = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const Chevron = ({ dir = 'left' }: { dir?: 'left' | 'right' }) => (
  <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true" style={{ transform: dir === 'right' ? 'scaleX(-1)' : undefined }}>
    <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Rich link bubble, the card Messages draws for a URL with Open Graph tags. */
export function LinkCard({ link, onOpen, hint, size = 'phone' }: { link: LinkPreview; onOpen?: () => void; hint?: boolean; size?: 'phone' | 'mac' }) {
  const body = (
    <>
      <img src={link.image} alt="" />
      <span className="lc-meta">
        <b>{link.title}</b>
        <span>{link.url.split('/')[0]}</span>
      </span>
    </>
  );
  return onOpen ? (
    <button type="button" className={`link-card is-${size} ${hint ? 'tap-hint' : ''}`} onClick={onOpen} aria-label={`Open link: ${link.title}`}>
      {body}
    </button>
  ) : (
    <div className={`link-card is-${size}`}>{body}</div>
  );
}

// ── iOS share sheet ────────────────────────────────────────────────────────

const SHARE_TARGETS = [
  { id: 'airdrop', name: 'AirDrop', bg: 'linear-gradient(#5ac8fa,#0a84ff)', glyph: '◎' },
  { id: 'messages', name: 'Messages', bg: 'linear-gradient(#6ef07a,#2ac34a)', glyph: 'msg' },
  { id: 'mail', name: 'Mail', bg: 'linear-gradient(#58b6ff,#1a73f0)', glyph: '✉' },
  { id: 'whatsapp', name: 'WhatsApp', bg: 'linear-gradient(#5fe07a,#25b244)', glyph: '✆' },
  { id: 'more', name: 'More', bg: '#e5e5ea', glyph: '•••' },
];

const PEOPLE = [
  { name: 'Sam', color: '#ff9f0a' },
  { name: 'Jordan', color: '#30b0c7' },
  { name: 'Priya', color: '#af52de' },
  { name: 'Leo', color: '#34c759' },
];

const MessagesGlyph = () => (
  <svg width="34" height="30" viewBox="0 0 34 30" aria-hidden="true">
    <path fill="#fff" d="M17 1C8.2 1 1 7 1 14.3c0 4.2 2.3 7.9 5.9 10.3-.2 1.6-1 3.3-2.6 4.7 3.2 0 5.8-1.3 7.4-2.8 1.6.5 3.3.7 5.3.7 8.8 0 16-6 16-13.3S25.8 1 17 1Z" />
  </svg>
);

/** hint: pulse the first person as the flow's next tap (off when the sheet is opened outside the flow). */
export function ShareSheet({ link, onMessages, onClose, onAccept, hint = true }: {
  link: LinkPreview;
  onMessages: () => void;
  onClose: () => void;
  onAccept?: () => void;
  hint?: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={`share-scrim ${open ? 'is-open' : ''}`} onClick={onClose}>
      <div className="share-sheet" role="dialog" aria-label="Share" onClick={(e) => e.stopPropagation()}>
        <div className="share-grabber" />
        <div className="share-head">
          <img src={link.image} alt="" />
          <span>
            <b>{link.title}</b>
            <small>{link.url}</small>
          </span>
          <button type="button" className="share-x" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="share-people" aria-label="Suggested people">
          {PEOPLE.map((p, i) => (
            <button key={p.name} type="button" className={i === 0 && hint ? 'tap-hint is-round' : ''} onClick={i === 0 ? onMessages : undefined} tabIndex={i === 0 ? 0 : -1}>
              <span className="share-avatar" style={{ background: p.color }}>
                {p.name[0]}
                <i>
                  <MessagesGlyph />
                </i>
              </span>
              {p.name}
            </button>
          ))}
        </div>
        <div className="share-apps">
          {SHARE_TARGETS.map((t) => (
            <button key={t.id} type="button" onClick={t.id === 'messages' ? onMessages : undefined} tabIndex={t.id === 'messages' ? 0 : -1} aria-disabled={t.id !== 'messages'}>
              <span className="share-app" style={{ background: t.bg, color: t.id === 'more' ? '#8e8e93' : '#fff' }}>
                {t.glyph === 'msg' ? <MessagesGlyph /> : t.glyph}
              </span>
              {t.name}
            </button>
          ))}
        </div>
        {onAccept && (
          <button type="button" className="share-accept" onClick={onAccept}>Simulate invite acceptance</button>
        )}
        <div className="share-actions" aria-hidden="true">
          <span>Copy</span>
          <span>Edit Actions…</span>
        </div>
      </div>
    </div>
  );
}

// ── iOS Messages ───────────────────────────────────────────────────────────

/** New message to Sam, the invite text prefilled; Send delivers it. */
export function IMessageCompose({ text, link, onSend, onCancel }: { text: string; link: LinkPreview; onSend: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(text);
  const [sending, setSending] = useState(false);
  const sendTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(sendTimer.current), []);
  const send = () => {
    if (sending) return;
    setSending(true);
    sendTimer.current = window.setTimeout(onSend, 650);
  };
  return (
    <div className="ios-app ios-msg is-compose">
      <header className="ios-nav">
        <button type="button" className="ios-link" onClick={onCancel}>
          Cancel
        </button>
        <b>New Message</b>
        <span />
      </header>
      <div className="ios-to">
        <span>To:</span>
        <span className="ios-chip">Sam</span>
      </div>
      <div className="ios-thread">
        {sending && (
          <div className="bubble-group is-out is-sending">
            <p className="bubble is-out">{draft}</p>
            <LinkCard link={link} />
            <small className="bubble-status">Delivered</small>
          </div>
        )}
      </div>
      {!sending && (
        <div className="ios-compose">
          <div className="ios-compose-card">
            <LinkCard link={link} />
            <textarea aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} />
          </div>
          <button type="button" className="ios-send tap-hint is-round" aria-label="Send" onClick={send}>
            <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
              <path d="M8 16V3M2.5 8 8 2.5 13.5 8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
      <div className="ios-keyboard" aria-hidden="true" />
    </div>
  );
}

/** The friend's iPhone: the thread with the host, invite just arrived. */
export function IMessageThread({ from, text, link, onOpen, arrived = true }: { from: string; text: string; link: LinkPreview; onOpen: () => void; arrived?: boolean }) {
  return (
    <div className="ios-app ios-msg">
      <header className="ios-nav is-thread">
        <span className="ios-link">
          <Chevron /> 2
        </span>
        <span className="ios-contact">
          <span className="ios-avatar">{from[0]}</span>
          <small>
            {from} <Chevron dir="right" />
          </small>
        </span>
        <span />
      </header>
      <div className="ios-thread">
        <p className="bubble-time">Today 6:02 PM</p>
        <div className="bubble-group is-in">
          <p className="bubble is-in">u around tonight?</p>
        </div>
        {arrived && <p className="bubble-time">Today {nowTime()}</p>}
        {arrived && (
          <div className="bubble-group is-in is-arrive">
            <p className="bubble is-in">{text}</p>
            <LinkCard link={link} onOpen={onOpen} hint />
          </div>
        )}
      </div>
      <div className="ios-compose is-idle" aria-hidden="true">
        <span className="ios-plus">+</span>
        <span className="ios-field">iMessage</span>
      </div>
    </div>
  );
}

// ── Safari ─────────────────────────────────────────────────────────────────

/** iOS Safari: page content with the compact address bar at the bottom. */
export function SafariIOS({ url, children, loading }: { url: string; children: ReactNode; loading?: boolean }) {
  return (
    <div className="ios-safari">
      <div className="ios-safari-page">{children}</div>
      <div className="ios-safari-bar">
        <div className="ios-safari-url">
          <span>ᴀA</span>
          <b>
            <svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1.5 5V3.5a3 3 0 0 1 6 0V5M1 5h7v5.5H1z" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
            {url.split('/')[0]}
          </b>
          <span>↻</span>
          {loading && <i className="ios-safari-progress" />}
        </div>
        <div className="ios-safari-tools" aria-hidden="true">
          <span>‹</span>
          <span>›</span>
          <span>⇪</span>
          <span>▢</span>
          <span>⧉</span>
        </div>
      </div>
    </div>
  );
}

// ── App Store ──────────────────────────────────────────────────────────────

/** Weekend's App Store page. Get → spinner ring → Open. */
export function AppStore({ onOpen }: { onOpen: () => void }) {
  const [phase, setPhase] = useState<'get' | 'loading' | 'open'>('get');
  const [pct, setPct] = useState(0);
  const timer = useRef<number>();
  useEffect(() => () => window.clearInterval(timer.current), []);
  const get = () => {
    setPhase('loading');
    let p = 0;
    timer.current = window.setInterval(() => {
      p = Math.min(1, p + 0.07 + Math.random() * 0.05);
      setPct(p);
      if (p >= 1) {
        window.clearInterval(timer.current);
        setPhase('open');
      }
    }, 120);
  };
  const r = 13;
  const c = 2 * Math.PI * r;
  return (
    <div className="ios-app app-store">
      <header className="ios-nav">
        <span className="ios-link">
          <Chevron /> Safari
        </span>
        <span />
        <span />
      </header>
      <div className="as-head">
        <img className="as-icon" src={asset('img/weekend-app-icon.webp')} alt="" />
        <div className="as-title">
          <h1>Weekend: Games on TV</h1>
          <p>Party games for everyone</p>
          <div className="as-get">
            {phase === 'get' && (
              <button type="button" className="as-btn tap-hint" onClick={get}>
                Get
              </button>
            )}
            {phase === 'loading' && (
              <span className="as-ring" role="progressbar" aria-label="Downloading" aria-valuenow={Math.round(pct * 100)}>
                <svg width="32" height="32" viewBox="0 0 32 32">
                  <circle cx="16" cy="16" r={r} fill="none" stroke="#d1d1d6" strokeWidth="2.5" />
                  <circle cx="16" cy="16" r={r} fill="none" stroke="#0a84ff" strokeWidth="2.5" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 16 16)" />
                  <rect x="12" y="12" width="8" height="8" rx="1.5" fill="#0a84ff" />
                </svg>
              </span>
            )}
            {phase === 'open' && (
              <button type="button" className="as-btn is-open tap-hint" onClick={onOpen}>
                Open
              </button>
            )}
            <small>In-App Purchases</small>
          </div>
        </div>
      </div>
      <div className="as-stats">
        <span>
          <small>4.8K RATINGS</small>
          <b>4.7</b>
          <i>★★★★★</i>
        </span>
        <span>
          <small>AGE</small>
          <b>4+</b>
          <i>Years Old</i>
        </span>
        <span>
          <small>CHART</small>
          <b>#12</b>
          <i>Family</i>
        </span>
        <span>
          <small>DEVELOPER</small>
          <b className="as-dev">◐</b>
          <i>Volley</i>
        </span>
      </div>
      <p className="as-desc">Play party games together on your TV, phone or computer. Trivia, Bingo, fighting games and more, with friends in the room or far away.</p>
      <div className="as-shots" aria-hidden="true">
        <img src={asset('img/bingo/tile.jpg')} alt="" />
        <img src={asset('img/cc/keyart.webp')} alt="" />
      </div>
    </div>
  );
}

// ── macOS ──────────────────────────────────────────────────────────────────

const Lights = () => (
  <span className="mac-lights" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

const MAC_CHATS = [
  { name: 'Maya', last: '', color: '#ff375f', on: true },
  { name: 'Jordan', last: 'haha yes 😂', color: '#30b0c7' },
  { name: 'Mom', last: 'Call me when you can', color: '#34c759' },
  { name: 'Book club', last: 'Priya: chapter 9 tho', color: '#af52de' },
];

/** Messages for Mac, the thread with the host selected, invite just arrived. */
export function MacMessages({ from, text, link, onOpen, arrived = true }: { from: string; text: string; link: LinkPreview; onOpen: () => void; arrived?: boolean }) {
  return (
    <div className="mac-window mac-messages">
      <aside className="mm-side">
        <div className="mm-side-top">
          <Lights />
        </div>
        <div className="mm-search" aria-hidden="true">Search</div>
        {MAC_CHATS.map((c) => (
          <div key={c.name} className={`mm-chat ${c.on ? 'is-on' : ''}`}>
            <span className="mm-avatar" style={{ background: c.color }}>
              {c.name[0]}
            </span>
            <span className="mm-chat-text">
              <b>
                {c.name === 'Maya' ? from : c.name}
                <small>{c.on ? (arrived ? 'now' : '6:02 PM') : 'Yesterday'}</small>
              </b>
              <span>{c.on ? (arrived ? text : 'u around tonight?') : c.last}</span>
            </span>
          </div>
        ))}
      </aside>
      <section className="mm-main">
        <header className="mm-head">
          <span className="mm-avatar is-sm">{from[0]}</span>
          <b>{from}</b>
        </header>
        <div className="mm-thread">
          <p className="bubble-time">iMessage · Today 6:02 PM</p>
          <div className="bubble-group is-in">
            <p className="bubble is-in">u around tonight?</p>
          </div>
          {arrived && <p className="bubble-time">Today {nowTime()}</p>}
          {arrived && (
            <div className="bubble-group is-in is-arrive">
              <p className="bubble is-in">{text}</p>
              <LinkCard link={link} onOpen={onOpen} hint size="mac" />
            </div>
          )}
        </div>
        <div className="mm-compose" aria-hidden="true">
          <span>iMessage</span>
        </div>
      </section>
    </div>
  );
}

/** Safari for Mac, full-window, with the page as children. */
export function MacSafari({ url, title, children, loading }: { url: string; title: string; children: ReactNode; loading?: boolean }) {
  return (
    <div className="mac-window mac-safari">
      <header className="ms-bar">
        <Lights />
        <span className="ms-nav" aria-hidden="true">
          ‹ &nbsp;›
        </span>
        <span className="ms-url">
          <svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1.5 5V3.5a3 3 0 0 1 6 0V5M1 5h7v5.5H1z" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
          {url}
          {loading && <i className="ms-progress" />}
        </span>
        <span className="ms-tools" aria-hidden="true">
          ⇪ &nbsp;+ &nbsp;⧉
        </span>
      </header>
      <div className="ms-tab" aria-hidden="true">
        <span>{title}</span>
      </div>
      <div className="ms-page">{children}</div>
    </div>
  );
}

/** The iOS App Clip card: slides up over Safari when the join link is an App
 *  Clip experience. Play runs the game without installing anything; the full
 *  app is one link away at the bottom. */
export function AppClipCard({
  title,
  subtitle,
  image,
  onPlay,
  onFullApp,
  onClose,
}: {
  title: string;
  subtitle: string;
  image: string;
  onPlay: () => void;
  onFullApp: () => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={`clip-scrim ${open ? 'is-open' : ''}`} onClick={onClose}>
      <div className="clip-card" role="dialog" aria-label="App Clip" onClick={(e) => e.stopPropagation()}>
        <div className="clip-art">
          <img src={image} alt="" />
          <button type="button" className="clip-x" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="clip-body">
          <h2>{title}</h2>
          <p>{subtitle}</p>
          <button type="button" className="clip-play tap-hint" onClick={onPlay}>
            Play
          </button>
        </div>
        <div className="clip-foot">
          <img src={asset('img/weekend-app-icon.webp')} alt="" />
          <span>
            <b>Weekend: Games on TV</b>
            <small>App Clip</small>
          </span>
          <button type="button" className="clip-full" onClick={onFullApp}>
            Get the full app
          </button>
        </div>
      </div>
    </div>
  );
}
