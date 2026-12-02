// ✕ → Exit for everyone. The game ends on every device at once: a dark-out
// "back to the hub" screen (the TV hub's subscription-success treatment: 90%
// black radial scrim, art that pops, heading and subtitle that rise) with a grid
// of clay icons, then everyone lands on the Weekend hub together.
// Mirrors the party-presence Site (sites/party-presence, bingo-desk.js).
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { SeatDot } from "./bingo";
import { asset, type BSeat, type Who } from "./store";

const RETURN_MS = 2600;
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
  game,
  desk,
  landscape,
  children,
  onArrive,
}: {
  /** Who pressed ✕ and exited for everyone. */
  by: Who;
  /** Whose device this is. */
  me: Who;
  seats: BSeat[];
  game: string;
  desk?: boolean;
  landscape?: boolean;
  /** The game screen, dimmed underneath while the return screen plays. */
  children?: ReactNode;
  /** Called once everyone lands on the hub. */
  onArrive?: () => void;
}) {
  const [phase, setPhase] = useState<"in" | "out" | "hub">("in");
  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const t1 = window.setTimeout(
      () => setPhase("out"),
      reduce ? 1600 : RETURN_MS,
    );
    const t2 = window.setTimeout(
      () => setPhase("hub"),
      reduce ? 1720 : RETURN_MS + 420,
    );
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);
  // The swap to the hub happens at 'out', while the return screen is still dark.
  useEffect(() => {
    if (phase === "out") onArrive?.();
  }, [phase, onArrive]);
  const ender = seats.find((x) => x.who === by);
  const mine = by === me;
  return (
    <div className={`hr ${landscape && phase === "in" ? "is-land" : ""}`}>
      {/* The game stays underneath only while the message plays. */}
      {phase === "in" && children}
      {/* The hub loads hidden behind the message, then takes over before the message fades,
          so the game never flashes back between the two. */}
      <div className={`hr-under ${phase === "in" ? "is-pre" : ""}`}>
        <HubHome
          by={by}
          me={me}
          seats={seats}
          game={game}
          desk={desk}
          landscape={landscape}
        />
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
  by: Who;
  me: Who;
  seats: BSeat[];
  game: string;
  desk?: boolean;
  landscape?: boolean;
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
