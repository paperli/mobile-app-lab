// ✕ → Exit for everyone. The game ends on every device at once: a dark-out
// "back to the hub" screen (the TV hub's subscription-success treatment: 90%
// black radial scrim, art that pops, heading and subtitle that rise) with a grid
// of clay icons, then everyone lands on the Weekend hub together.
// Mirrors the party-presence Site (sites/party-presence, bingo-desk.js).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SeatDot } from "./bingo";
import { characterOf, setProfile, useProfiles } from "./party-modals";
import { asset, finishLaunch, launchGame, set, type BSeat, type State, type Who } from "./store";

export const RETURN_MS = 2600;
export const REDUCED_RETURN_MS = 1600;
const ICONS = ["home", "controller", "ball", "trophy"];
const TILE_COLORS = ["#FFDA0A", "#FF7A8A", "#2EC4B6", "#A78BFA"];

/**
 * The party-presence hub (sites/party-presence). The claude.ai artifact publishes it beside
 * this page under party/; the GitHub Pages build sets VITE_HUB_URL to its /party-presence/ copy.
 */
export const HUB_URL =
  (import.meta.env.VITE_HUB_URL as string | undefined) ?? "party/index.html";

export function BackToHub({
  by,
  me,
  seats,
  desk,
  landscape,
  children,
  arrived,
  hub,
}: {
  /** Who pressed ✕ and exited for everyone. */
  by: Who;
  /** Whose device this is. */
  me: Who;
  seats: BSeat[];
  desk?: boolean;
  landscape?: boolean;
  /** The game screen, dimmed underneath while the return screen plays. */
  children?: ReactNode;
  /** In an invite flow the return runs on the shared party clock. */
  arrived?: boolean;
  hub?: ReactNode;
}) {
  const [local, setLocal] = useState<"in" | "out" | "hub">(arrived ? "hub" : "in");
  useEffect(() => {
    if (arrived === false) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const returnMs = reduced ? REDUCED_RETURN_MS : RETURN_MS;
    const fadeMs = reduced ? 120 : 420;
    const t1 = arrived === undefined ? window.setTimeout(() => setLocal("out"), returnMs) : undefined;
    const t2 = window.setTimeout(() => setLocal("hub"), arrived ? fadeMs : returnMs + fadeMs);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [arrived]);
  const phase = arrived === undefined ? local : arrived ? (local === "hub" ? "hub" : "out") : "in";
  const ender = seats.find((x) => x.who === by);
  const mine = by === me;
  return (
    <div className={`hr ${landscape && phase === "in" ? "is-land" : ""}`}>
      {/* The game stays underneath only while the message plays. */}
      {phase === "in" && (
        <div className="hr-under" ref={(element) => { if (element) element.inert = true; }}>
          {children}
        </div>
      )}
      {/* The hub loads hidden behind the message, then takes over before the message fades,
          so the game never flashes back between the two. */}
      <div className={`hr-under ${phase === "in" ? "is-pre" : ""}`}>
        {hub ?? <HubHome me={me} seats={seats} desk={desk} />}
      </div>
      {phase !== "hub" && (
        <div
          className={`hr-return ${phase === "out" ? "is-out" : ""}`}
          role="status"
        >
          <div className="hr-scrim" />
          <div className="hr-grid" aria-hidden="true">
            {ICONS.map((id, i) => (
              <span
                key={id}
                className="hr-tile"
                style={{ "--tile": TILE_COLORS[i], "--i": i } as CSSProperties}
              >
                <img src={asset(`img/hub-return/${id}.webp`)} alt="" />
              </span>
            ))}
          </div>
          <div className="hr-copy">
            {!mine && ender && (
              <span className="hr-by">
                <SeatDot
                  name={ender.name}
                  who={ender.who}
                  size={40}
                  color={ender.color}
                />
              </span>
            )}
            <h2>
              {mine
                ? "You ended the game"
                : `${ender?.name ?? "The host"} ended the game`}
            </h2>
            <p>Heading back to the hub together…</p>
            <span className="hr-bar">
              <i style={{ animationDuration: `${RETURN_MS - 500}ms` }} />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Where everyone lands: the real Weekend hub from the party-presence prototype,
 * embedded (?embed=desk|phone) with this party seated, you first. Desktop gets
 * the desktop hub in its top-bar layout; phones get the iOS-style phone hub.
 */
function HubHome({
  me,
  seats,
  desk,
}: {
  me: Who;
  seats: BSeat[];
  desk?: boolean;
}) {
  const mine = seats.find((x) => x.who === me);
  const party = [
    mine,
    ...seats.filter((x) => x.who !== me && x.state === "joined"),
  ]
    .filter(Boolean)
    .map((x) => x!.name);
  const src = `${HUB_URL}?embed=${desk ? "desk" : "phone"}&layout=topbar&party=${encodeURIComponent(party.join(","))}`;
  return (
    <div className={`hr-hub ${desk ? "is-desk" : ""}`}>
      <iframe className="hr-frame" src={src} title="Weekend hub" />
    </div>
  );
}

const hubOrigin = new URL(HUB_URL, location.href).origin;
const defaultCharacter = { host: "ays-04", guest: "ays-05" };

/** Each device gets its own hub view. The stage owns the party and the game it launches. */
export function PartyHub({ me, seats, desk, launch }: {
  me: Who;
  seats: BSeat[];
  desk: boolean;
  launch: State["launch"];
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const profiles = useProfiles();
  const ordered = [...seats.filter((seat) => seat.who === me), ...seats.filter((seat) => seat.who !== me)];
  const partyData = JSON.stringify(ordered.map(({ who, name }) => ({
    name,
    character: profiles[who]?.character ?? defaultCharacter[who],
  })));
  const initialParty = useRef(partyData);
  const src = `${HUB_URL}?embed=${desk ? "desk" : "phone"}&layout=topbar&managed=1&party=${encodeURIComponent(initialParty.current)}`;
  const actorIndex = launch ? ordered.findIndex((seat) => seat.who === launch.by) : -1;

  const syncParty = () => {
    const target = frame.current?.contentWindow;
    target?.postMessage({ type: "weekend:sync-party", party: JSON.parse(partyData) }, hubOrigin);
    if (launch && actorIndex >= 0) {
      target?.postMessage({ type: "weekend:play-launch", game: launch.game, actorIndex }, hubOrigin);
    }
  };

  useEffect(syncParty, [partyData, launch, actorIndex]);

  useLayoutEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== hubOrigin || event.source !== frame.current?.contentWindow) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (data.game === "bingo" || data.game === "fighter") {
        if (data.type === "weekend:hub-launch") launchGame(data.game, me);
        if (data.type === "weekend:launch-finished") finishLaunch(data.game);
      }
      if (data.type === "weekend:hub-profile" && typeof data.name === "string" && typeof data.character === "string") {
        const name = data.name.trim().slice(0, 24);
        if (!name || !characterOf(data.character)) return;
        setProfile(me, { name, character: data.character });
        set(me === "host" ? { hostName: name } : { guestName: name });
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [me]);

  return (
    <div className={`hr-hub ${desk ? "is-desk" : ""}`}>
      <iframe className="hr-frame" ref={frame} src={src} onLoad={syncParty} title="Weekend hub" />
    </div>
  );
}
