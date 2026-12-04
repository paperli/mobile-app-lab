import { useEffect, useState } from 'react';
import { BingoCard, ExitGameDialog, SeatDot, TopBar, type PartyControls } from './bingo';
import { FIGHTERS, fighter, type Fighter } from './fighter';
import { asset, type BSeat, type Who } from './store';
import './round.css';

export const DEMO_ROUND_MS = 6_000;

const GAME_INFO = {
  bingo: { name: 'Bingo', logo: 'img/bingo/logo.png', result: 'Bingo!' },
  fighter: { name: 'Cerebral Combat', logo: 'img/cc/logo.webp', result: 'Knockout!' },
};

const CALLS = [7, 22, 38, 64, 54, 13, 30, 43, 69, 59, 3, 27, 33, 71, 49];
const BALL_COLORS = ['#e5484d', '#ff9f1c', '#1b9e5c', '#4c6ef5', '#9b5de5'];

function useRoundProgress(playing: boolean, startedAt?: number) {
  const [openedAt] = useState(Date.now);
  const [now, setNow] = useState(Date.now);
  const start = startedAt ?? openedAt;

  useEffect(() => {
    if (!playing) return;
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 150);
    return () => window.clearInterval(timer);
  }, [playing, start]);

  return playing ? Math.min(1, Math.max(0, (now - start) / DEMO_ROUND_MS)) : 1;
}

function BingoBall({ number }: { number: number }) {
  const column = Math.floor((number - 1) / 15);
  const letter = 'BINGO'[column];
  return (
    <span className="pr-bingo-ball" style={{ background: BALL_COLORS[column] }} aria-label={`${letter} ${number}`}>
      <span>{letter}</span>
      <b>{number}</b>
    </span>
  );
}

function BingoRound({ round, progress, desk, me }: { round: number; progress: number; desk: boolean; me: Who }) {
  const first = ((round - 1) * 5) % CALLS.length;
  const count = Math.min(5, 1 + Math.floor(progress * 5));
  const called = CALLS.slice(first, first + count);
  const latest = called[called.length - 1];
  return (
    <div className="pr-bingo-layout">
      <div className="pr-bingo-call">
        {!desk && <img className="pr-bingo-logo" src={asset(GAME_INFO.bingo.logo)} alt="Bingo" />}
        <h2>Round {round}</h2>
        <p>Latest call</p>
        <div className="pr-bingo-latest" key={latest}>
          <BingoBall number={latest} />
        </div>
        <ol className="pr-bingo-history" aria-label="Previous calls">
          {called.slice(0, -1).map((number) => (
            <li key={number}><BingoBall number={number} /></li>
          ))}
        </ol>
      </div>
      <BingoCard seed={round * 7 + (me === 'guest' ? 4 : 0)} size={desk ? 'desk' : 'phone'} />
    </div>
  );
}

function Combatant({ who, name, character, health }: { who: Who; name: string; character: Fighter; health: number }) {
  return (
    <figure className={`pr-combatant is-${who}`}>
      <figcaption>
        <strong>{name}</strong>
        <span>{character.name}</span>
        <span className="pr-health" role="meter" aria-label={`${name}’s health`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(health * 100)}>
          <span style={{ width: `${health * 100}%` }} />
        </span>
      </figcaption>
      <img src={asset(`img/cc/fighters/${character.id}-stand.webp`)} alt="" />
    </figure>
  );
}

function CombatRound({ seats, host, guest, round, progress, winner }: { seats: BSeat[]; host: Fighter; guest: Fighter; round: number; progress: number; winner: Who }) {
  const health = (who: Who) => 1 - progress * (who === winner ? 0.52 : 1);
  return (
    <div className="pr-combat-layout">
      <h2>Round {round}</h2>
      <div className="pr-combat-match">
        <Combatant who="host" name={seats.find((seat) => seat.who === 'host')?.name ?? 'Player 1'} character={host} health={health('host')} />
        <span className="pr-versus" aria-label="versus">VS</span>
        <Combatant who="guest" name={seats.find((seat) => seat.who === 'guest')?.name ?? 'Opponent'} character={guest} health={health('guest')} />
      </div>
    </div>
  );
}

type PartyRoundProps = {
  game: 'bingo' | 'fighter';
  phase: 'playing' | 'results';
  round: number;
  seats: BSeat[];
  partySeats: BSeat[];
  me: Who;
  isHost: boolean;
  desk: boolean;
  fighters: { host: string; guest: string | null };
  winner: Who;
  /** Epoch timestamp shared by the device views so a round can be remounted mid-play. */
  startedAt?: number;
  onReplay: () => void;
  onLobby: () => void;
  onExit: () => void;
} & PartyControls;

export function PartyRound({ game, phase, round, seats, partySeats, me, isHost, desk, fighters, winner, startedAt, onReplay, onLobby, onExit, partyActive, onLeave, onAcceptInvite }: PartyRoundProps) {
  const [lobbyRequestRound, setLobbyRequestRound] = useState<number | null>(null);
  const info = GAME_INFO[game];
  const playing = phase === 'playing';
  const progress = useRoundProgress(playing, startedAt);
  const host = fighter(fighters.host) ?? FIGHTERS[0];
  const guest = fighter(fighters.guest) ?? FIGHTERS[1];
  const winningSeat = seats.find((seat) => seat.who === winner);
  const background = game === 'bingo' ? 'img/bingo/stage-set-clear.webp' : `img/cc/stages/${host.stage}-panel.webp`;

  return (
    <section className={`party-round is-${game}${desk ? ' is-desk' : ''}`} aria-label={`${info.name} round ${round}`}>
      <TopBar
        seats={partySeats}
        me={me}
        desk={desk}
        compact={!desk && game === 'fighter'}
        game={{ name: info.name, logo: asset(info.logo) }}
        mode={playing || !isHost ? 'game' : 'lobby'}
        showBack={isHost}
        onBack={() => setLobbyRequestRound(round)}
        onExit={onExit}
        partyActive={partyActive}
        onLeave={onLeave}
        onAcceptInvite={onAcceptInvite}
      />
      <div className="pr-stage">
        <img className="pr-backdrop" src={asset(background)} alt="" />
        <div className="pr-action" aria-hidden={!playing || undefined}>
          {game === 'bingo' ? (
            <BingoRound round={round} progress={progress} desk={desk} me={me} />
          ) : (
            <CombatRound seats={seats} host={host} guest={guest} round={round} progress={progress} winner={winner} />
          )}
        </div>
        {!playing && (
          <div className="pr-results">
            <div className="pr-results-card">
              <div className="pr-results-copy" role="status">
                <p className="pr-results-round">Round {round} complete</p>
                {winningSeat && <SeatDot name={winningSeat.name} who={winner} size={48} color={winningSeat.color} />}
                <h2>{info.result}</h2>
                <p>{winner === me ? 'You won this round.' : `${winningSeat?.name ?? 'Your opponent'} won this round.`}</p>
              </div>
              {isHost && (
                <div className="pr-results-actions">
                  <button type="button" className="pr-replay" onClick={onReplay}>Play again</button>
                  <button type="button" className="pr-lobby" onClick={onLobby}>Back to lobby</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {isHost && lobbyRequestRound === round && (
        <ExitGameDialog
          game={info.name}
          destination="lobby"
          onCancel={() => setLobbyRequestRound(null)}
          onConfirm={() => {
            setLobbyRequestRound(null);
            onLobby();
          }}
        />
      )}
    </section>
  );
}
