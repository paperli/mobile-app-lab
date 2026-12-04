// Hash routes: '' → flow picker, #fighter / #bingo-phone / #bingo-desktop →
// the stage with the host's phone and the friend's device side by side.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { IPhone, MacBook, MAC, PHONE } from './devices';
import { AppClipCard, AppStore, IMessageCompose, IMessageThread, MacMessages, MacSafari, SafariIOS, ShareSheet, type LinkPreview } from './os';
import { CCJoinPage, CCPhoneLobby, CCWebSelect, type HostPhase } from './fighter';
import { TopBarStates } from './bars';
import { BingoDesktopLobby, BingoJoinPage, BingoPhoneLobby, WeekendLaunch } from './bingo';
import { BackToHub, HUB_URL, PartyHub, REDUCED_RETURN_MS, RETURN_MS } from './hubreturn';
import { HubPartyJoin } from './hub-invite';
import { resetProfiles } from './party-modals';
import { PartyRound, DEMO_ROUND_MS } from './round';
import {
  GAME_NAMES,
  SCENARIOS,
  acceptPartyInvite,
  advanceParty,
  asset,
  bingoSeats,
  canAcceptPartyInvite,
  canLaunchGame,
  fighterPick,
  go,
  endGame,
  isHubInvite,
  isInviteRound,
  joinGame,
  joinHubParty,
  leaveParty,
  lockFighter,
  nameOf,
  partyBarSeats,
  partySeats,
  replayRound,
  returnToLobby,
  sitOut,
  startBingo,
  toggleReady,
  guestName,
  inviteText,
  inviteUrl,
  roomHost,
  isScenarioId,
  reached,
  restart,
  scenario,
  set,
  stepIndex,
  useStore,
  type ScenarioId,
  type State,
  type Step,
  type Who,
} from './store';

// ── Routing ────────────────────────────────────────────────────────────────

const readHash = () => location.hash.replace(/^#\/?/, '').split('?')[0];
function useHash() {
  return useSyncExternalStore(
    (l) => {
      window.addEventListener('hashchange', l);
      return () => window.removeEventListener('hashchange', l);
    },
    readHash
  );
}

export function App() {
  const hash = useHash();
  if (isScenarioId(hash)) return <Stage key={hash} id={hash} />;
  if (hash === 'keep-playing') return <Stage key={hash} id="bingo-desktop" fromParty />;
  if (hash === 'top-bar') return <TopBarStates />;
  // #flows, #components and #hubs are shareable anchors into the landing page.
  return <Home anchor={TOC.some((t) => t.id === hash) ? hash : null} />;
}

// ── Link preview per game ──────────────────────────────────────────────────

function linkFor(s: State): LinkPreview {
  const url = inviteUrl(s);
  if (s.scenario === 'hub-party') {
    return { image: asset('img/hubs/topbar.webp'), title: `${s.hostName} invited you to Weekend`, url };
  }
  return scenario(s).game === 'fighter'
    ? { image: asset('img/cc/lobby-bg.webp'), title: `${s.hostName} challenged you to Cerebral Combat`, url }
    : { image: asset('img/bingo/tile.jpg'), title: `${s.hostName} saved you a seat at Bingo`, url };
}

/** Briefly true after `key` changes: a page load in the browser chrome. */
function useLoading(key: string, ms = 700) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = window.setTimeout(() => setLoading(false), ms);
    return () => window.clearTimeout(t);
  }, [key, ms]);
  return loading;
}

function partyControls(s: State, who: Who) {
  return {
    partyActive: s.partyMembers.includes(who),
    partySeats: partyBarSeats(s, who),
    onLeave: () => leaveParty(who, s.run),
    onAcceptInvite: canAcceptPartyInvite(s) ? () => acceptPartyInvite(who, s.run) : undefined,
  };
}

// ── The host's phone ───────────────────────────────────────────────────────

function HostScreen({ s }: { s: State }) {
  const sc = scenario(s);
  const link = linkFor(s);
  const sent = reached(s, 'inbox');
  const share = s.phase === 'lobby' && !s.members.includes('guest') ? () => go('share') : undefined;

  let lobby: ReactNode;
  if (sc.game === 'fighter') {
    const phase: HostPhase = s.step === 'joined' ? 'ready' : s.step === 'select' ? 'picking' : sent ? 'invited' : 'waiting';
    lobby = <CCPhoneLobby {...partyControls(s, 'host')} me={s.hostFighter} friend={s.guestFighter} phase={phase} onShare={share} shareHint={s.step === 'lobby'} seats={partySeats(s)} onExit={() => endGame('host')} />;
  } else {
    // Maya pressed Sit Out: her phone is back on the name step.
    if (!s.order.includes('host')) return <HostSetup s={s} />;
    lobby = (
      <BingoPhoneLobby
        {...partyControls(s, 'host')}
        me="host"
        seats={bingoSeats(s)}
        started={s.step === 'started'}
        onInvite={share}
        inviteHint={s.step === 'lobby'}
        onStart={() => startBingo('host')}
        startHint={s.step === 'ready'}
        onSitOut={() => sitOut('host', s.gameCount, s.run)}
        onReady={() => toggleReady('host')}
        onExit={() => endGame('host')}
      />
    );
  }

  if (s.step === 'compose')
    return <IMessageCompose text={inviteText(s)} link={link} onSend={() => go('inbox')} onCancel={() => go('lobby')} />;
  return (
    <>
      {lobby}
      {s.step === 'share' && <ShareSheet link={link} onMessages={() => go('compose')} onClose={() => go('lobby')} />}
    </>
  );
}

const guestJoins = () => joinGame('guest');

function HostSetup({ s }: { s: State }) {
  const [name, setName] = useState(s.hostName);
  return (
    <BingoJoinPage
      device="app"
      host={s.hostName}
      name={name}
      onName={setName}
      onJoin={() => joinGame('host', { hostName: name.trim() })}
      focus
      seats={bingoSeats(s)}
    />
  );
}

// ── The friend's device ────────────────────────────────────────────────────

function GuestScreen({ s }: { s: State }) {
  const sc = scenario(s);
  const link = linkFor(s);
  const url = inviteUrl(s);
  // A page load in the browser: once when the link opens. Sit Out and Join
  // are in-page changes, so they don't reload.
  // The App Clip card is an overlay on the join page, not a new page.
  const loadKey = sc.game === 'bingo' && sc.guestDevice === 'mac' ? String(reached(s, 'join')) : s.step === 'clip' ? 'join' : s.step;
  const loading = useLoading(loadKey);
  const before = !reached(s, 'inbox');
  const open = () => go('join');

  if (!s.members.includes('guest') && (s.ended || s.phase !== 'lobby' || !isInviteRound(s)) && !before) {
    const expired = <div className="stage-invite-ended"><h2>This invite has expired</h2><p>{s.hostName} has moved on from this lobby.</p></div>;
    return sc.guestDevice === 'mac'
      ? <MacSafari url={url} title="Weekend">{expired}</MacSafari>
      : <SafariIOS url={url}>{expired}</SafariIOS>;
  }
  if (s.step === 'inbox' || before) {
    return sc.guestDevice === 'mac' ? (
      <MacMessages from={s.hostName} text={inviteText(s)} link={link} onOpen={open} arrived={!before} />
    ) : (
      <IMessageThread from={s.hostName} text={inviteText(s)} link={link} onOpen={open} arrived={!before} />
    );
  }

  if (sc.game === 'fighter') {
    const select = (
      <CCWebSelect
        {...partyControls(s, 'guest')}
        host={s.hostFighter}
        pick={s.guestFighter}
        locked={s.step === 'joined'}
        onPick={(id) => set({ guestFighter: id })}
        onLock={() => lockFighter('guest')}
        seats={partySeats(s)}
        onExit={() => endGame('guest')}
      />
    );
    return (
      // Two page loads: the link opens the join page, then Join opens character select.
      <MacSafari url={url} title="Cerebral Combat · Weekend" loading={loading && s.step !== 'joined'}>
        {loading && s.step !== 'joined' ? null : s.step === 'join' ? (
          <CCJoinPage host={s.hostName} hostFighter={s.hostFighter} name={s.guestName} onName={(v) => set({ guestName: v })} onJoin={() => joinGame('guest', { step: 'select' })} />
        ) : (
          select
        )}
      </MacSafari>
    );
  }

  const seats = bingoSeats(s);
  const inLobby = s.order.includes('guest');
  const lobbyProps = {
    ...partyControls(s, 'guest'),
    me: 'guest' as const,
    seats,
    started: s.step === 'started',
    onStart: () => startBingo('guest'),
    startHint: s.step === 'ready',
    readyHint: s.step === 'joined',
    onSitOut: () => sitOut('guest', s.gameCount, s.run),
    onReady: () => toggleReady('guest'),
    onExit: () => endGame('guest'),
  };
  // Back from the lobby (Sit Out): the name is kept and focused.
  const returning = s.guestLeft;
  if (sc.guestDevice === 'mac') {
    const page = inLobby ? (
      <BingoDesktopLobby {...lobbyProps} />
    ) : (
      <BingoJoinPage device="desktop" host={s.hostName} name={s.guestName} onName={(v) => set({ guestName: v })} onJoin={guestJoins} focus={returning} seats={seats} />
    );
    return (
      <MacSafari url={s.fromParty ? 'weekend.com' : url} title="Bingo · Weekend" loading={loading}>
        {!loading && page}
      </MacSafari>
    );
  }

  switch (s.step) {
    case 'join':
    case 'clip':
      return (
        <>
          <SafariIOS url={url} loading={loading}>
            {/* Keyed on the step so closing the App Clip card resets Join's pending state. */}
            {!loading && <BingoJoinPage key={s.step} device="phone" host={s.hostName} name={s.guestName} onName={(v) => set({ guestName: v })} onJoin={() => go('clip')} />}
          </SafariIOS>
          {s.step === 'clip' && (
            <AppClipCard
              title={`Play Bingo with ${s.hostName}`}
              subtitle="Join instantly, no download"
              image={asset('img/bingo/hero.jpg')}
              onPlay={() => go('opening', { fullApp: false })}
              onFullApp={() => go('store', { fullApp: true })}
              onClose={() => go('join')}
            />
          )}
        </>
      );
    case 'store':
      return <AppStore onOpen={() => go('opening')} />;
    case 'opening':
      // Play (App Clip) or Open (full app) carries the invite: Sam already pressed Join, so this joins.
      return <WeekendLaunch host={s.hostName} clip={!s.fullApp} onDone={guestJoins} />;
    case 'setup':
      return <BingoJoinPage device="app" host={s.hostName} name={s.guestName} onName={(v) => set({ guestName: v })} onJoin={guestJoins} focus seats={seats} />;
    default:
      return <BingoPhoneLobby {...lobbyProps} />;
  }
}

/** The link joins the party on Home. Game selection comes after both hubs are together. */
function HubInviteDevice({ s, who, desk }: { s: State; who: Who; desk: boolean }) {
  const link = linkFor(s);
  const text = inviteText(s);
  const sender = who === 'host';
  const joinedHub = s.members.includes(who) || s.waitingAtHub.includes(who);
  const loading = useLoading(`${desk}:${s.step === 'join'}`, 450);
  const beforeShare = useRef<Step>('lobby');
  const canInvite = sender && s.phase === 'hub' && canAcceptPartyInvite(s);
  const sending = sender && (s.step === 'share' || s.step === 'compose');
  const openInvite = () => {
    if (!canInvite || sending) return;
    beforeShare.current = s.step;
    go('share');
  };

  if (!sender && s.step === 'join') {
    const join = !loading && <HubPartyJoin hostName={s.hostName} onJoin={joinHubParty} />;
    return desk ? <MacSafari url={link.url} title="Join the party · Weekend" loading={loading}>{join}</MacSafari>
      : <SafariIOS url={link.url} loading={loading}>{join}</SafariIOS>;
  }
  if (!sender && (!joinedHub || s.step === 'inbox')) {
    const messages = { from: s.hostName, text, link, onOpen: () => go('join'), arrived: s.step === 'inbox' };
    return desk ? <MacMessages {...messages} /> : <IMessageThread {...messages} />;
  }

  const hub = (
    <PartyHub
      me={who}
      seats={partyBarSeats(s, who)}
      desk={desk}
      launch={s.launch}
      partyActive={s.partyMembers.includes(who)}
      canJoinParty={canInvite}
      canLaunch={canLaunchGame(s)}
      inviteFlow
      localLaunch={false}
      onInvite={sender ? openInvite : undefined}
      run={s.run}
    />
  );

  if (desk) return <MacSafari url="weekend.com" title="Weekend">{hub}</MacSafari>;
  return (
    <>
      <div className="hub-invite-frame" ref={(element) => { if (element) element.inert = sending; }}>{hub}</div>
      {sender && s.step === 'share' && (
        <ShareSheet link={link} onMessages={() => go('compose')} onClose={() => go(beforeShare.current)} />
      )}
      {sender && s.step === 'compose' && (
        <div className="hub-invite-compose">
          <IMessageCompose text={text} link={link} onSend={() => go('inbox')} onCancel={() => go(beforeShare.current)} />
        </div>
      )}
    </>
  );
}

function ContinuedLobby({ s, who, desk, phase }: { s: State; who: Who; desk: boolean; phase: 'lobby' | 'starting' }) {
  if (s.game === 'fighter') {
    const lead = roomHost(s) ?? 'host';
    const opponent = lead === 'host' ? 'guest' : 'host';
    const leadPick = fighterPick(s, lead) ?? 'max';
    const seats = partySeats(s);
    if (who === lead) {
      return (
        <CCPhoneLobby
          {...partyControls(s, who)}
          who={who}
          desk={desk}
          me={leadPick}
          friend={fighterPick(s, opponent)}
          phase={phase === 'starting' ? 'ready' : s.order.length > 1 ? 'picking' : 'waiting'}
          seats={seats}
          onExit={() => endGame(who)}
          onSoloStart={s.order.length === 1 ? () => lockFighter(who) : undefined}
        />
      );
    }
    return (
      <CCWebSelect
        {...partyControls(s, who)}
        me={who}
        desk={desk}
        challenge={false}
        host={leadPick}
        pick={fighterPick(s, who)}
        locked={phase === 'starting'}
        round={s.round}
        onPick={(id) => set(who === 'host' ? { hostFighter: id } : { guestFighter: id })}
        onLock={() => lockFighter(who)}
        seats={seats}
        onExit={() => endGame(who)}
      />
    );
  }

  const seats = bingoSeats(s);
  if (!s.order.includes(who)) return <BingoRejoin s={s} who={who} desk={desk} />;
  const Lobby = desk ? BingoDesktopLobby : BingoPhoneLobby;
  return (
    <Lobby
      {...partyControls(s, who)}
      me={who}
      seats={seats}
      started={phase === 'starting'}
      onStart={() => startBingo(who)}
      onExit={() => endGame(who)}
      onSitOut={() => sitOut(who, s.gameCount, s.run)}
      onReady={() => toggleReady(who)}
      startHint
      readyHint
    />
  );
}

function BingoRejoin({ s, who, desk }: { s: State; who: Who; desk: boolean }) {
  const [name, setName] = useState(nameOf(s, who));
  return (
    <BingoJoinPage
      device={desk ? 'desktop' : 'app'}
      host={nameOf(s, roomHost(s) ?? 'host')}
      name={name}
      onName={setName}
      onJoin={() => joinGame(who, who === 'host' ? { hostName: name.trim() } : { guestName: name.trim() })}
      seats={bingoSeats(s)}
      focus
    />
  );
}

function phoneLandscape(s: State, who: Who) {
  return s.game === 'fighter' && s.members.includes(who) && s.phase !== 'hub' && s.phase !== 'launching';
}

function DeviceGame({ s, who, desk }: { s: State; who: Who; desk: boolean }) {
  if (isHubInvite(s)) return <HubInviteDevice s={s} who={who} desk={desk} />;
  const invite = who === 'host' ? <HostScreen s={s} /> : <GuestScreen s={s} />;
  const waitingAtHub = s.waitingAtHub.includes(who);
  if (!waitingAtHub && !s.members.includes(who)) return invite;

  const phase = s.ended?.from ?? s.phase;
  const inLobby = phase === 'lobby' || phase === 'starting';
  const inviteLobby = isInviteRound(s) && inLobby;
  const seats = partySeats(s);
  let content: ReactNode = inviteLobby ? invite : null;
  if (inLobby && !inviteLobby) content = <ContinuedLobby s={s} who={who} desk={desk} phase={phase} />;
  if (phase === 'playing' || phase === 'results') {
    content = (
      <PartyRound
        {...partyControls(s, who)}
        game={s.game}
        phase={phase}
        startedAt={s.phaseAt}
        round={s.round}
        me={who}
        isHost={who === roomHost(s)}
        desk={desk}
        seats={seats}
        fighters={{ host: s.hostFighter, guest: s.guestFighter }}
        winner={s.order[(s.round - 1) % s.order.length]}
        onReplay={() => replayRound(who)}
        onLobby={() => returnToLobby(who, s.round)}
        onExit={() => endGame(who)}
      />
    );
  }

  if (s.ended || waitingAtHub || s.phase === 'hub' || s.phase === 'launching') {
    const hub = (
      <PartyHub
        me={who}
        seats={partyBarSeats(s, who)}
        desk={desk}
        launch={waitingAtHub ? null : s.launch}
        partyActive={s.partyMembers.includes(who)}
        canJoinParty={canAcceptPartyInvite(s)}
        localLaunch={waitingAtHub && s.phase !== 'hub'}
        run={s.run}
      />
    );
    const screen = (
      <BackToHub
        by={s.ended?.by ?? who}
        me={who}
        seats={partySeats(s, s.members)}
        desk={desk}
        landscape={!desk && phoneLandscape(s, who)}
        arrived={waitingAtHub || s.phase !== 'returning'}
        hub={hub}
      >
        {inviteLobby && desk ? <ContinuedLobby s={s} who={who} desk phase={phase} /> : content}
      </BackToHub>
    );
    return desk ? <MacSafari url="weekend.com" title="Weekend">{screen}</MacSafari> : screen;
  }

  if (!desk || inviteLobby) return content;
  return <MacSafari url={s.gameCount === 1 && !s.fromParty ? inviteUrl(s) : 'weekend.com'} title={`${GAME_NAMES[s.game]} · Weekend`}>{content}</MacSafari>;
}

// ── Stage ──────────────────────────────────────────────────────────────────

function useFit(ref: React.RefObject<HTMLElement>, w: number, h: number) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      setScale(Math.min(1, r.width / w, r.height / h));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, w, h]);
  return scale;
}

const LABEL_H = 34;

function Device({ who, s, size, label, active, desk = false }: {
  who: Who;
  s: State;
  size: { w: number; h: number };
  label: ReactNode;
  active: boolean;
  desk?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const scale = useFit(box, size.w, size.h + LABEL_H);
  const hubInvite = isHubInvite(s);
  const onInvite = isInviteRound(s) && !s.ended && !s.waitingAtHub.includes(who) && s.phase === 'lobby';
  const connected = s.members.includes(who) || s.waitingAtHub.includes(who);
  const readingMessages = hubInvite
    ? s.step !== 'join' && (s.step === 'inbox' || !connected)
    : !connected && (!reached(s, 'inbox') || s.step === 'inbox');
  const light = hubInvite
    ? (who === 'host' ? s.step === 'compose' : readingMessages || s.step === 'join')
    : onInvite && (who === 'host' ? s.step === 'compose' : readingMessages || s.step === 'store');
  const screen = <DeviceGame s={s} who={who} desk={desk} />;
  const frame = desk ? (
    <MacBook label={`${guestName(s)}’s Mac`} app={readingMessages ? 'Messages' : 'Safari'}>
      {screen}
    </MacBook>
  ) : (
    <IPhone label={`${nameOf(s, who)}’s ${who === 'host' ? 'phone' : 'iPhone'}`} landscape={phoneLandscape(s, who)} dark={!light}>
      {screen}
    </IPhone>
  );
  return (
    <div className="stage-device-box" ref={box}>
      <div className="stage-device-fit" style={{ width: size.w * scale, height: size.h * scale + LABEL_H }}>
        <h2 className={active ? 'is-active' : ''}>{label}</h2>
        <div className="stage-device-scale" style={{ width: size.w, height: size.h, transform: `scale(${scale})` }}>
          {frame}
        </div>
      </div>
    </div>
  );
}

const phoneSize = (land: boolean) =>
  land ? { w: PHONE.h + PHONE.bezel * 2, h: PHONE.w + PHONE.bezel * 2 } : { w: PHONE.w + PHONE.bezel * 2, h: PHONE.h + PHONE.bezel * 2 };
const MAC_SIZE = { w: MAC.w + MAC.bezel * 2 + MAC.overhang * 2, h: MAC.h + MAC.bezel * 2 + MAC.chin };

function useNarrow() {
  const q = '(max-width: 899px)';
  const [narrow, setNarrow] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

function partyStatus(s: State) {
  const game = GAME_NAMES[s.game];
  const next = GAME_NAMES[s.game === 'bingo' ? 'fighter' : 'bingo'];
  switch (s.phase) {
    case 'starting':
      return `${game} is starting for the whole party.`;
    case 'playing':
      return `Everyone is playing ${game} · Round ${s.round}.`;
    case 'results': {
      const host = roomHost(s);
      return `${host ? nameOf(s, host) : 'The host'} can start round ${s.round + 1} or bring the party back to the ${game} lobby.`;
    }
    case 'returning':
      return `${game} ended for everyone. The party is heading back to the hub.`;
    case 'hub':
      return `Choose ${next} from either hub to bring the whole party into the next game.`;
    case 'launching':
      return s.launch ? `Getting ${GAME_NAMES[s.launch.game]} ready for the party.` : '';
    case 'lobby':
      return s.game === 'bingo'
        ? 'When everyone is ready, the player with the crown can start Bingo.'
        : 'Choose a fighter and lock in to start the match on both devices.';
  }
}

function Stage({ id, fromParty = false }: { id: ScenarioId; fromParty?: boolean }) {
  const s = useStore();
  const again = useCallback(() => {
    resetProfiles();
    restart(id, fromParty);
  }, [id, fromParty]);
  useLayoutEffect(again, [again]);
  const sc = SCENARIOS[id];
  const hubFlow = id === 'hub-party';
  const [recipientDevice, setRecipientDevice] = useState<'mac' | 'iphone'>(sc.guestDevice);
  const guestDevice = hubFlow ? recipientDevice : sc.guestDevice;
  const title = fromParty ? 'Keep playing together' : sc.title;
  useEffect(() => {
    document.title = `${title} · Invite flow`;
  }, [title]);

  const { run, phase, phaseAt } = s;
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = {
      lobby: 0,
      starting: 3100,
      playing: DEMO_ROUND_MS,
      results: 0,
      returning: reduced ? REDUCED_RETURN_MS : RETURN_MS,
      hub: 0,
      launching: reduced ? 900 : 5200,
    }[phase];
    if (!delay) return;
    const timer = window.setTimeout(() => advanceParty(run, phase, phaseAt), Math.max(0, phaseAt + delay - Date.now()));
    return () => window.clearTimeout(timer);
  }, [run, phase, phaseAt]);

  const idx = Math.max(0, stepIndex(s));
  const cur = sc.steps[idx] ?? sc.steps[0];
  const done = s.step === sc.steps[sc.steps.length - 1].step;
  const nextPlayer = isHubInvite(s) && phase === 'hub' ? cur.device
    : phase !== 'lobby' ? undefined : isInviteRound(s) && !done ? cur.device
    : s.game === 'bingo'
      ? s.order.find((who) => who !== roomHost(s) && !s.ready.includes(who)) ?? roomHost(s)
      : s.order[1] ?? roomHost(s);
  const narrow = useNarrow();
  const [view, setView] = useState<Who>('host');
  useEffect(() => {
    if (nextPlayer) setView(nextPlayer);
  }, [nextPlayer, run]);

  const sittingOut = phase === 'lobby' && s.game === 'bingo' ? s.members.find((who) => !s.order.includes(who)) : undefined;
  const showParty = fromParty || done || !!s.ended || s.gameCount > 1;
  const hostSize = phoneSize(phoneLandscape(s, 'host'));
  const guestSize = guestDevice === 'mac' ? MAC_SIZE : phoneSize(phoneLandscape(s, 'guest'));
  const deviceName = (who: Who) => `${nameOf(s, who)}’s ${who === 'host' ? 'phone' : guestDevice === 'mac' ? 'Mac' : 'iPhone'}`;

  // Centre the two devices as one group on a shared top line: pad every box by
  // half the space the tallest device leaves free.
  const floor = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = floor.current;
    if (!el || narrow) return;
    const align = () => {
      const boxes = [...el.querySelectorAll<HTMLElement>('.stage-device-box')];
      const fits = [...el.querySelectorAll<HTMLElement>('.stage-device-fit')];
      if (!boxes.length) return;
      const tallest = Math.max(...fits.map((f) => f.offsetHeight));
      const room = Math.min(...boxes.map((b) => b.clientHeight));
      const pad = Math.max(0, (room - tallest) / 2);
      boxes.forEach((b) => (b.style.paddingTop = `${pad}px`));
    };
    align();
    const ro = new ResizeObserver(align);
    el.querySelectorAll('.stage-device-fit, .stage-device-box').forEach((n) => ro.observe(n));
    return () => ro.disconnect();
  }, [narrow, id, s.run, guestDevice]);

  if (s.scenario !== id || s.fromParty !== fromParty) return null;

  return (
    <div className={`stage ${narrow ? 'is-narrow' : ''}`}>
      <aside className="stage-rail">
        <a className="stage-back" href="#">
          ← All flows
        </a>
        <img className="stage-wk" src={asset('img/weekend-logo.svg')} alt="Weekend" />
        <h1>{title}</h1>
        <p className="stage-blurb">{fromParty ? 'Maya and Sam are already in Bingo. Try another round, then head back to the hub and launch Cerebral Combat.' : sc.blurb}</p>
        {hubFlow && (
          <div className="stage-recipient">
            <span id="recipient-device-label">Recipient device</span>
            <div className="stage-toggle" role="group" aria-labelledby="recipient-device-label">
              <button type="button" aria-pressed={guestDevice === 'mac'} onClick={() => setRecipientDevice('mac')}>Desktop</button>
              <button type="button" aria-pressed={guestDevice === 'iphone'} onClick={() => setRecipientDevice('iphone')}>Phone</button>
            </div>
          </div>
        )}
        {!fromParty && <ol className="stage-steps">
          {sc.steps.map((st, i) => (
            <li key={st.step} className={i < idx || (done && i === idx) ? 'is-done' : i === idx ? 'is-now' : ''} aria-current={i === idx ? 'step' : undefined}>
              <span className="stage-num">{i < idx || (done && i === idx) ? '✓' : i + 1}</span>
              <span>
                {st.label}
                {i === idx && !done && !s.ended && <small>On {deviceName(st.device)}</small>}
              </span>
            </li>
          ))}
        </ol>}
        {showParty && <p className="stage-detour" role="status"><b>{hubFlow ? 'Play together' : 'Keep playing together'}</b> {partyStatus(s)}</p>}
        {sittingOut && (
          <p className="stage-detour" role="status">
            <b>Sit Out</b> {nameOf(s, sittingOut)} can press Join on their device to take their seat again.
          </p>
        )}
        {phase === 'lobby' && s.game === 'bingo' && !sittingOut && reached(s, 'joined') && !showParty && (
          <p className="stage-tip">Try Sit Out on either device: it goes back to the name step and the seat shows Joining.</p>
        )}
        <div className="stage-tools">
          <button type="button" className="stage-btn" onClick={again}>
            ↺ Restart
          </button>
          {done && !fromParty && (
            <span className="stage-done" role="status">
              {hubFlow ? `${GAME_NAMES[s.game]} launched` : 'Invite complete'}
            </span>
          )}
        </div>
        <details className="stage-principles">
          <summary>Design principles</summary>
          <Principles compact />
        </details>
        {!hubFlow && (
          <p className="stage-hint">
            <span className="stage-hint-dot" /> The pulsing ring marks the next tap.
          </p>
        )}
      </aside>

      <main className="stage-floor">
        {narrow && guestDevice === 'mac' && <p className="stage-note">Best on a laptop: the Mac screen is small at phone width.</p>}
        {narrow && (
          <div className="stage-toggle" role="tablist" aria-label="Device">
            {(['host', 'guest'] as const).map((d) => (
              <button key={d} type="button" role="tab" aria-selected={view === d} onClick={() => setView(d)}>
                {deviceName(d)}
                {nextPlayer === d && <i className="stage-toggle-dot" aria-label="next step here" />}
              </button>
            ))}
          </div>
        )}
        <div className={`stage-devices is-${guestDevice}`} ref={floor}>
          {(!narrow || view === 'host') && (
            <section className="stage-col is-host" style={{ flexGrow: narrow ? 1 : hostSize.w }}>
              <Device
                key={`h${s.run}`}
                who="host"
                s={s}
                size={hostSize}
                active={nextPlayer === 'host'}
                label={
                  <>
                    {deviceName('host')} <small>inviter</small>
                  </>
                }
              />
            </section>
          )}
          {(!narrow || view === 'guest') && (
            <section className="stage-col is-guest" style={{ flexGrow: narrow ? 1 : guestSize.w }}>
              <Device
                key={`g${s.run}`}
                who="guest"
                desk={guestDevice === 'mac'}
                s={s}
                size={guestSize}
                active={nextPlayer === 'guest'}
                label={
                  <>
                    {deviceName('guest')} <small>invited friend</small>
                  </>
                }
              />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

// ── Design principles ──────────────────────────────────────────────────────

const PRINCIPLES = [
  {
    n: 1,
    title: 'Sharing just works',
    line: 'One link carries the whole invite. Friends can open it on desktop or phone to join the game lobby or meet up on the hub.',
    status: 'Shown in the invite flows',
    stories: [
      { who: 'Host', text: 'As a host, I want to send my friends one link from the lobby, so inviting them takes seconds.' },
      { who: 'Invited friend', text: 'As an invited friend, I want that link to take care of every setup step, so one tap gets me playing with my friends.' },
    ],
  },
  {
    n: 2,
    title: 'Playing again is a no-brainer',
    line: 'Once a group is together, it stays together. The next game is one pick away, with no new invites.',
    status: 'Replay and switch games with the same party',
    stories: [{ who: 'Party player', text: 'As a player in a party, I want to start another round or pick the next game for our whole group.' }],
  },
];

function Principles({ compact }: { compact?: boolean }) {
  return (
    <ol className={`principles ${compact ? 'is-compact' : ''}`}>
      {PRINCIPLES.map((p) => (
        <li key={p.n} className="principle">
          <span className="principle-num" aria-hidden="true">
            {p.n}
          </span>
          <div className="principle-body">
            <h3>{p.title}</h3>
            {!compact && <p className="principle-line">{p.line}</p>}
            <ul className="principle-stories">
              {p.stories.map((st) => (
                <li key={st.who}>
                  <small>{st.who}</small>
                  {st.text}
                </li>
              ))}
            </ul>
            <p className="principle-status is-shown">{p.status}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// ── Home ───────────────────────────────────────────────────────────────────

const CARDS: { id: ScenarioId; art: string; logo?: string; devices: string }[] = [
  { id: 'hub-party', art: 'img/hubs/topbar.webp', devices: 'iPhone → Desktop or phone' },
  { id: 'fighter', art: 'img/cc/lobby-bg.webp', logo: 'img/cc/logo.webp', devices: 'iPhone → Mac browser' },
  { id: 'bingo-phone', art: 'img/bingo/lobby-stage.jpg', logo: 'img/bingo/logo.png', devices: 'iPhone → iPhone App Clip' },
  { id: 'bingo-desktop', art: 'img/bingo/stage-set-clear.webp', logo: 'img/bingo/logo.png', devices: 'iPhone → Mac browser' },
];

/** Desktop hubs open index.html with a `query` (the layout); the phone hub is its own page, `page`. */
type Hub = { query?: string; page?: string; title: string; tag?: string; blurb: string; art: string };
const hubHref = (h: Hub) => (h.page ? HUB_URL.replace(/index\.html$/, h.page) : `${HUB_URL}?${h.query}`);
/** The current direction: our top bar on desktop, and the phone hub. */
const HUBS: Hub[] = [
  { query: 'layout=topbar', title: 'Desktop hub', tag: 'Same bar as the games', blurb: 'Our Weekend top bar in its hub state: the logo, then the mic, the party and Invite. It stays pinned while the shelves scroll.', art: 'img/hubs/topbar.webp' },
  { page: 'phone.html', title: 'Phone hub', tag: 'iPhone', blurb: 'The Weekend iOS Home wearing the same top bar, with its own Bingo launch and party.', art: 'img/hubs/phone.webp' },
];
/** Earlier party-presence explorations, kept in a collapsed archive. */
const HUB_ARCHIVE: Hub[] = [
  { query: 'layout=sidebar', title: 'The sidebar', blurb: 'The whole crew always in view, in a rail that expands for account actions and Invite to Party.', art: 'img/hubs/sidebar.webp' },
  { query: 'layout=line', title: 'The party line', blurb: 'A circle for every friend across the top of the artwork, with your account anchored on the right.', art: 'img/hubs/line.webp' },
  { query: 'layout=bar', title: 'The header bar', blurb: 'A solid header gives the logo and your people a place of their own; the artwork starts below.', art: 'img/hubs/bar.webp' },
];

function HubCard({ h }: { h: Hub }) {
  return (
    <a className="home-card" href={hubHref(h)}>
      <span className="home-art is-shot">
        <img src={asset(h.art)} alt="" />
      </span>
      <span className="home-body">
        <small>{h.tag ?? 'Desktop hub'}</small>
        <b>{h.title}</b>
        <span>{h.blurb}</span>
        <em>
          Open the hub <span aria-hidden="true">→</span>
        </em>
      </span>
    </a>
  );
}

/** Jump-to links. Scrolls in place, so the hash router (#fighter, #top-bar…) is left alone. */
const TOC = [
  { id: 'flows', label: 'Invite flows' },
  { id: 'components', label: 'Components' },
  { id: 'hubs', label: 'Hub prototypes' },
];
function scrollToSection(id: string, smooth = true) {
  document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

/** A section heading with a # link to copy or share (e.g. …/artifact/…#hubs). */
function SectionHead({ id, gap, children }: { id: string; gap?: boolean; children: ReactNode }) {
  return (
    <h2 className={`home-sub ${gap ? 'home-sub-gap' : ''}`} id={id}>
      {children}
      <a
        className="home-anchor"
        href={`#${id}`}
        aria-label={`Link to ${children}`}
        onClick={(e) => {
          e.preventDefault();
          if (location.hash === `#${id}`) scrollToSection(id);
          else location.hash = id;
        }}
      >
        #
      </a>
    </h2>
  );
}

function Toc() {
  return (
    <nav className="home-toc" aria-label="On this page">
      <span>Jump to</span>
      {TOC.map((t) => (
        <a
          key={t.id}
          href={`#${t.id}`}
          onClick={(e) => {
            // Put the section in the address (shareable); Home scrolls to it on the hash change.
            e.preventDefault();
            if (location.hash === `#${t.id}`) scrollToSection(t.id);
            else location.hash = t.id;
          }}
        >
          {t.label}
        </a>
      ))}
    </nav>
  );
}

function Home({ anchor }: { anchor: string | null }) {
  useEffect(() => {
    document.title = 'Invite a friend · Weekend prototype';
  }, []);
  // Opened with #hubs (or #flows / #components): land on that section.
  const first = useRef(true);
  useEffect(() => {
    if (!anchor) return;
    const smooth = !first.current;
    first.current = false;
    const t = window.setTimeout(() => scrollToSection(anchor, smooth), smooth ? 0 : 60);
    return () => window.clearTimeout(t);
  }, [anchor]);
  return (
    <div className="home">
      <header className="home-head">
        <img src={asset('img/weekend-logo.svg')} alt="Weekend" />
        <span className="home-tag">Prototype</span>
      </header>
      <h1>Share a link, play together</h1>
      <p className="home-lede">
        Invite a friend from a game lobby or meet on the hub first. Once you’re together, play another round or choose a game with the same party.
      </p>
      <section className="home-principles" aria-labelledby="principles-h">
        <h2 id="principles-h">Design principles</h2>
        <Principles />
      </section>
      <Toc />
      <SectionHead id="flows">Invite flows</SectionHead>
      <div className="home-grid">
        {CARDS.map((c) => {
          const sc = SCENARIOS[c.id];
          return (
            <a key={c.id} className="home-card" href={`#${c.id}`}>
              <span className="home-art">
                <img src={asset(c.art)} alt="" />
                {c.logo && <img className="home-logo" src={asset(c.logo)} alt="" />}
              </span>
              <span className="home-body">
                <small>{c.devices}</small>
                <b>{sc.title}</b>
                <span>{sc.blurb}</span>
                <em>
                  Run the flow <span aria-hidden="true">→</span>
                </em>
              </span>
            </a>
          );
        })}
      </div>
      <a className="home-link home-continue" href="#keep-playing">
        <b>Keep playing together</b>
        <span>Start with both players in Bingo. Play another round, then launch Cerebral Combat from the hub.</span>
        <em aria-hidden="true">→</em>
      </a>
      <SectionHead id="components" gap>
        Components
      </SectionHead>
      <a className="home-link" href="#top-bar">
        <b>Top bar states</b>
        <span>Lobby ✕, gameplay ‹, hub logo, mic on and muted, the party menu. Phone and desktop.</span>
        <em aria-hidden="true">→</em>
      </a>
      <SectionHead id="hubs" gap>
        Hub prototypes
      </SectionHead>
      <p className="home-section-lede">
        Explore the desktop and phone hubs that the party returns to between games. Launch Bingo here to preview the original launch animation.
      </p>
      <div className="home-grid">
        {HUBS.map((h) => (
          <HubCard key={h.title} h={h} />
        ))}
      </div>
      <details className="home-archive">
        <summary>
          <span>Archive</span> Earlier hub layouts <small>{HUB_ARCHIVE.length}</small>
        </summary>
        <p className="home-section-lede">Other ways we explored showing the party on the desktop hub. Each still runs the Bingo launch and exit.</p>
        <div className="home-grid">
          {HUB_ARCHIVE.map((h) => (
            <HubCard key={h.title} h={h} />
          ))}
        </div>
      </details>
    </div>
  );
}
