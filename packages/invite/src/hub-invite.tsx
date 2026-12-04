import { useId } from 'react';
import { Portrait, useProfile } from './party-modals';
import { asset } from './store';
import './hub-invite.css';

export function HubPartyJoin({ hostName, onJoin }: { hostName: string; onJoin: () => void }) {
  const titleId = useId();
  const host = useProfile('host');

  return (
    <div className="hub-invite">
      <header className="hub-invite__brand">
        <img src={asset('img/weekend-logo.svg')} width={110} height={28} alt="Weekend" />
      </header>
      <section className="hub-invite__content" aria-labelledby={titleId}>
        <div className="hub-invite__card">
          <div className="hub-invite__portrait" aria-hidden="true">
            <Portrait character={host.character ?? 'ays-04'} size={84} />
          </div>
          <h2 id={titleId}>{hostName} invited you to a party</h2>
          <p>Pick a game together in the hub.</p>
          <button className="hub-invite__join tap-hint" type="button" onClick={onJoin}>
            Join party
          </button>
        </div>
      </section>
    </div>
  );
}
