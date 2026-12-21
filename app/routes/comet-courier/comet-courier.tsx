import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  CirclePause,
  Flame,
  Orbit,
  Rocket,
  RotateCcw,
} from "lucide-react";
import { GameHeader } from "~/components/GameHeader";
import { buildGameJsonLd, buildPageMeta } from "~/lib/seo";
import { recordGamePlay } from "~/lib/storage";
import {
  BOARD_SIZE,
  ROUTES,
  cometPositions,
  createFlight,
  createProgress,
  loadProgress,
  moveFlight,
  saveProgress,
  type CourierProgress,
  type Direction,
} from "./courier-engine";
import "./courier.css";

const TITLE = "Comet Courier";
const PATH = "/comet-courier";
const DESCRIPTION =
  "Pick up cargo and deliver it across three turn-based space routes. Dodge moving comets and beat your fewest moves.";

export function meta() {
  return buildPageMeta({
    title: `${TITLE} | GRames 2027`,
    description: DESCRIPTION,
    path: PATH,
    jsonLd: buildGameJsonLd({
      name: TITLE,
      description: DESCRIPTION,
      path: PATH,
      genre: "Strategy / Puzzle",
    }),
  });
}

const KEYS: Partial<Record<string, Direction>> = {
  arrowup: "up",
  w: "up",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowdown: "down",
  s: "down",
  ".": "wait",
};

const CONTROLS = [
  { direction: "up", label: "Move up", Icon: ArrowUp },
  { direction: "left", label: "Move left", Icon: ArrowLeft },
  { direction: "wait", label: "Wait one turn", Icon: CirclePause },
  { direction: "right", label: "Move right", Icon: ArrowRight },
  { direction: "down", label: "Move down", Icon: ArrowDown },
] as const;

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function location(position: number): string {
  const row = Math.floor(position / BOARD_SIZE) + 1;
  return `column ${(position % BOARD_SIZE) + 1}, row ${row}`;
}

export default function CometCourier() {
  const [progress, setProgress] = useState(createProgress);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storage = browserStorage();
    if (storage) setProgress(loadProgress(storage));
  }, []);

  const route = ROUTES[progress.selected];
  const { flight, best } = progress.routes[progress.selected];
  const comets = cometPositions(route, flight.moves);
  const nextComets = cometPositions(route, flight.moves + 1);

  function store(next: CourierProgress) {
    setProgress(next);
    const storage = browserStorage();
    if (storage) saveProgress(storage, next);
  }

  function move(direction: Direction) {
    const next = moveFlight(route, flight, direction);
    if (next === flight) return;

    const finished = next.outcome === "delivered";
    const newBest = finished ? Math.min(best ?? next.moves, next.moves) : best;
    const routes = progress.routes.map((saved, index) =>
      index === progress.selected ? { flight: next, best: newBest } : saved
    );
    store({ ...progress, routes });
    if (finished) {
      try {
        recordGamePlay("comet-courier");
      } catch {
        // Shared statistics are optional when browser storage is blocked.
      }
    }
  }

  function restart() {
    const routes = progress.routes.map((saved, index) =>
      index === progress.selected
        ? { ...saved, flight: createFlight(route) }
        : saved
    );
    store({ ...progress, routes });
    boardRef.current?.focus({ preventScroll: true });
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = KEYS[event.key.toLowerCase()];
    if (!direction || flight.outcome !== "flying") return;
    event.preventDefault();
    move(direction);
  }

  const status =
    flight.outcome === "delivered"
      ? `Delivery complete in ${flight.moves} moves!`
      : flight.outcome === "crashed"
      ? "A comet hit your courier. Restart the route to try again."
      : flight.cargo
      ? "Cargo aboard. Reach the green dock."
      : "Pick up the amber cargo box.";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <GameHeader
        title={TITLE}
        subtitle="A turn-based space delivery puzzle. Every move advances the comets."
        emoji="🚀"
        bestLabel={best === null ? null : `Best: ${best} moves`}
        controlsHint="Arrow keys / WASD / touch"
      />

      <div className="courier-layout">
        <section
          className="courier-console"
          aria-label="Courier controls"
          onKeyDown={handleKey}
        >
          <div className="courier-readout">
            <div>
              <p className="courier-stage">{route.name}</p>
              <p className="courier-moves">
                Moves <strong>{flight.moves}</strong>
              </p>
            </div>
            <button className="courier-restart" type="button" onClick={restart}>
              <RotateCcw size={17} aria-hidden="true" /> Restart
            </button>
          </div>
          <div
            ref={boardRef}
            tabIndex={0}
            role="group"
            aria-label="Flight board"
            aria-describedby="courier-instructions courier-coordinates"
            className="courier-board"
            data-flight-state={flight.outcome}
          >
            {Array.from({ length: BOARD_SIZE ** 2 }, (_, position) => {
              const ship = position === flight.position;
              const cargo = !flight.cargo && position === route.cargo;
              const dock = position === route.dock;
              const comet = comets.includes(position);
              return (
                <div
                  className="courier-cell"
                  key={position}
                  aria-hidden="true"
                  data-rock={route.rocks.includes(position) || undefined}
                  data-comet={comet || undefined}
                  data-next={
                    flight.outcome === "flying" && nextComets.includes(position)
                      ? true
                      : undefined
                  }
                  data-ship={ship || undefined}
                  data-cargo={cargo || undefined}
                  data-dock={dock || undefined}
                >
                  {ship ? (
                    <Rocket />
                  ) : comet ? (
                    <Flame />
                  ) : cargo ? (
                    <Box />
                  ) : dock ? (
                    <Orbit />
                  ) : null}
                </div>
              );
            })}
          </div>
          <p
            className="courier-status"
            role="status"
            data-outcome={flight.outcome}
          >
            {status}
            <span className="sr-only" id="courier-coordinates">
              {` Ship at ${location(flight.position)}. Cargo at ${location(
                route.cargo
              )}. Dock at ${location(route.dock)}. Next comets at ${nextComets
                .map(location)
                .join(" and ")}.`}
            </span>
          </p>
          <div
            className="courier-pad"
            role="group"
            aria-label="Flight controls"
          >
            {CONTROLS.map(({ direction, label, Icon }) => (
              <button
                aria-label={label}
                className={`courier-key courier-key-${direction}`}
                disabled={flight.outcome !== "flying"}
                key={direction}
                onClick={() => move(direction)}
                type="button"
              >
                <Icon size={21} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        <aside className="courier-sidebar">
          <section
            className="courier-panel"
            aria-labelledby="courier-routes-title"
          >
            <h2 id="courier-routes-title">Choose a route</h2>
            <div className="courier-routes">
              {ROUTES.map((candidate, index) => {
                const record = progress.routes[index].best;
                return (
                  <button
                    aria-pressed={index === progress.selected}
                    key={candidate.name}
                    onClick={() => store({ ...progress, selected: index })}
                    type="button"
                  >
                    <span>{candidate.name}</span>
                    <span>
                      {record === null
                        ? `${index + 1} of ${ROUTES.length}`
                        : `Best ${record}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            className="courier-panel"
            aria-labelledby="courier-how-title"
          >
            <h2 id="courier-how-title">How to fly</h2>
            <p id="courier-instructions">
              Fly over the amber box, then reach the green dock. Focus the board
              and use the arrow keys or WASD, or use the controls below the
              board. Press period or the center button to wait a turn.
            </p>
            <ul className="courier-legend">
              <li>
                <Flame size={18} aria-hidden="true" /> Comet now
              </li>
              <li>
                <span className="courier-legend-next" aria-hidden="true" />{" "}
                Comet next turn
              </li>
              <li>
                <span className="courier-legend-rock" aria-hidden="true" />{" "}
                Blocked tile
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
