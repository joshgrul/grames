import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Dices,
  ExternalLink,
  Gamepad2,
  Keyboard,
  Maximize2,
  Minimize2,
  MousePointer2,
  Play,
  RotateCcw,
  Search,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  CLASSIC_GAMES,
  CLASSIC_GENRES,
  filterClassicGames,
  getClassicGameById,
  getPlayedClassicIds,
  markClassicPlayed,
  searchKey,
  type ClassicGameEntry,
  type ClassicGenre,
} from "~/data/classic-games";
import { COOLMATH_DIRECTORY_PATH, COOLMATH_GAMES } from "~/data/coolmath";
import { buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import { recordGamePlay } from "~/lib/storage";
import "./classics.css";

export function meta() {
  return buildPageMeta({
    title: "2010s Web Classics | GRames",
    description:
      "Play 2048, Hextris and more open-source browser games. Search the Coolmath directory for Run 3, Bloxorz, Papa’s Freezeria and more school favorites.",
    path: "/classics",
  });
}

// These legacy games position a board or canvas at fixed pixel coordinates.
// Scale the whole browsing context so pointer coordinates still match the board.
const minimumSize: Record<string, [number, number]> = {
  core: [1024, 675],
  coil: [920, 560],
  "radius-raid": [970, 730],
  trust: [1000, 690],
  adarkroom: [930, 590],
  "cube-composer": [940, 640],
  "particle-clicker": [780, 530],
  "tower-game": [320, 480],
  hexgl: [600, 480],
  "2048-classic": [310, 420],
  "2584": [310, 420],
  parity: [340, 510],
};

function Player({ game, back }: { game: ClassicGameEntry; back: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const counted = useRef(false);
  const [reload, setReload] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [muted, setMuted] = useState(!sound.isEnabled());
  const [expanded, setExpanded] = useState(false);
  // A mute change must never navigate the frame or restart the game.
  const [source] = useState(game.entryPath + (muted ? "?muted=1" : ""));

  function syncAudio() {
    frame.current?.contentWindow?.postMessage(
      { type: "grames-classic-mute", muted },
      location.origin
    );
  }

  useEffect(() => sound.subscribe(() => setMuted(!sound.isEnabled())), []);
  useEffect(syncAudio, [muted]);

  useEffect(() => {
    const stage = screen.current!;
    const iframe = frame.current!;
    const [minWidth, minHeight] = minimumSize[game.id] ?? [300, 360];
    const observer = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        if (!width || !height) return;
        const tiles = game.id === "2048-classic" || game.id === "2584";
        const boardHeight = tiles && width >= 510 ? 690 : minHeight;
        const scale = Math.min(1, width / minWidth, height / boardHeight);
        iframe.style.width = Math.floor(width / scale) + "px";
        iframe.style.height = Math.floor(height / scale) + "px";
        iframe.style.transform = "scale(" + scale + ")";
      }
    );
    observer.observe(stage);
    const timer = window.setTimeout(
      () => setStatus((s) => (s === "loading" ? "error" : s)),
      25000
    );
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [game.id, reload]);

  useEffect(() => {
    const change = () =>
      setExpanded(document.fullscreenElement === shell.current);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("fullscreenchange", change);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  function toggleScreen() {
    // Always size the player immediately. Embedded browsers can leave the
    // native fullscreen request pending, and some phones don't support it.
    if (expanded) {
      setExpanded(false);
      if (document.fullscreenElement === shell.current) {
        void document.exitFullscreen().catch(() => {});
      }
    } else {
      setExpanded(true);
      void shell.current?.requestFullscreen?.().catch(() => {});
    }
    frame.current?.focus({ preventScroll: true });
  }

  function loaded() {
    const doc = frame.current?.contentDocument;
    // A 404 may return the app shell. Never count it as a session.
    if (
      !doc ||
      doc.querySelector("script[data-game]")?.getAttribute("data-game") !==
        game.id
    ) {
      setStatus("error");
      return;
    }
    setStatus("ready");
    syncAudio();
    frame.current?.focus({ preventScroll: true });
    if (!counted.current) {
      counted.current = true;
      markClassicPlayed(game.id);
      recordGamePlay("classics");
    }
  }

  return (
    <div className="classics">
      <div className="cabinet" ref={shell} data-expanded={expanded}>
        <div className="controls">
          <Link
            to={back}
            aria-label="Back to classics"
            title="Back to classics"
          >
            <ArrowLeft />
          </Link>
          <h1 className="font-display truncate font-bold">{game.title}</h1>
          <button
            type="button"
            aria-label={muted ? "Unmute game" : "Mute game"}
            title={muted ? "Unmute game" : "Mute game"}
            onClick={() => {
              setMuted(!muted);
              frame.current?.focus();
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button
            type="button"
            aria-label="Reload game"
            title="Reload game"
            onClick={() => {
              setStatus("loading");
              setReload((n) => n + 1);
            }}
          >
            <RotateCcw />
          </button>
          <button
            type="button"
            aria-label={expanded ? "Exit full screen" : "Full screen"}
            title={expanded ? "Exit full screen" : "Full screen"}
            onClick={toggleScreen}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
        <div className="screen" ref={screen}>
          <iframe
            key={reload}
            ref={frame}
            title={game.title}
            src={source}
            sandbox="allow-scripts allow-same-origin allow-modals"
            referrerPolicy="no-referrer"
            onLoad={loaded}
            onError={() => setStatus("error")}
          />
          {status !== "ready" && (
            <div className="load-state" role="status">
              {status === "loading" ? (
                "Loading " + game.title + "…"
              ) : (
                <>
                  The game couldn’t load. Try Reload or{" "}
                  <a href={game.sourceUrl} target="_blank" rel="noreferrer">
                    visit the creator
                  </a>
                  .
                </>
              )}
            </div>
          )}
        </div>
        <div className="instructions">
          {game.touchFriendly ? <Smartphone /> : <Keyboard />}
          <p>{game.controls}</p>
        </div>
      </div>
      <div className="credits">
        <span>
          {game.creator} · {game.year}
        </span>
        <a href={game.sourceUrl} target="_blank" rel="noreferrer">
          Source <ArrowUpRight />
        </a>
        <a href="/classics/LICENSES.md" target="_blank" rel="noreferrer">
          {game.license} · Credits
        </a>
      </div>
    </div>
  );
}

function CoolmathLinks({ games }: { games: typeof COOLMATH_GAMES }) {
  return (
    <ul className="destinations">
      {games.map(({ url, title }) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <span>{title}</span>
            <ArrowUpRight aria-hidden="true" />
            <span className="sr-only">
              {" "}
              on Coolmath Games, opens in a new tab
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function Classics() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<ClassicGenre>("All");
  const [touch, setTouch] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const selected = mounted && getClassicGameById(params.get("game") ?? "");
  const directory = mounted && params.get("shelf") === "coolmath";
  const browse = "/classics";
  const allLinks = COOLMATH_DIRECTORY_PATH;

  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!selected) setRecent(getPlayedClassicIds());
  }, [selected]);

  if (selected)
    return (
      <Player
        key={selected.id}
        game={selected}
        back={directory ? allLinks : browse}
      />
    );

  const key = searchKey(query);
  const titles = filterClassicGames(genre, query).filter(
    (game) => !touch || game.touchFriendly
  );
  const matches = COOLMATH_GAMES.filter(({ title }) =>
    searchKey(title).includes(key)
  );
  const external =
    directory || key
      ? matches.sort((a, b) =>
          a.title.localeCompare(b.title, "en", { numeric: true })
        )
      : matches.slice(0, 6);
  const previous = getClassicGameById(recent[0] ?? "");
  const playLink = (id: string) =>
    browse + "?game=" + id + (directory ? "&shelf=coolmath" : "");
  function clearFilters() {
    setGenre("All");
    setQuery("");
    setTouch(false);
  }

  const coolmath = (
    <section className="coolmath" aria-labelledby="external-heading">
      <div className="shelf-title">
        <h2 id="external-heading">
          <ExternalLink /> Coolmath favorites
        </h2>
        {!directory && !key && (
          <Link to={allLinks}>
            All {COOLMATH_GAMES.length} games <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <p>
        These links open the official game pages in a new tab. Some favorites
        predate the 2010s.
      </p>
      {external.length > 0 ? (
        <CoolmathLinks games={external} />
      ) : (
        <p>
          No Coolmath titles match.{" "}
          <button onClick={clearFilters}>Clear search</button>
        </p>
      )}
    </section>
  );

  return (
    <div className="classics">
      <section className="marquee">
        <div className="eyebrow">
          <Gamepad2 /> GRames / Computer lab
        </div>
        <h1 className="font-display">
          2010s <span>Web Classics</span>
        </h1>
        <p>
          Revisit a school favorite or pick a new game for the last five minutes
          of class.
        </p>
        <div className="find">
          <label>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 2048, Run 3, Papa’s…"
              aria-label="Search games on GRames and Coolmath"
            />
          </label>
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")}>
              <X />
            </button>
          )}
        </div>
        <div className="pixel-monitor" aria-hidden="true">
          <div>
            <span>PLAY</span>
            <i />
          </div>
        </div>
      </section>

      <nav className="shelves" aria-label="Game collections">
        <Link
          to={browse}
          onClick={clearFilters}
          aria-current={!directory ? "page" : undefined}
        >
          Play here <b>{CLASSIC_GAMES.length}</b>
        </Link>
        <Link
          to={allLinks}
          onClick={clearFilters}
          aria-current={directory ? "page" : undefined}
        >
          Coolmath <b>{COOLMATH_GAMES.length}</b>
          <ArrowUpRight />
        </Link>
      </nav>
      {key && (
        <p className="result" role="status">
          {titles.length} on GRames · {matches.length} on Coolmath
        </p>
      )}

      {(!key || directory || !titles.length) && coolmath}
      {(!directory || !!key) && (
        <section className="built-in" aria-labelledby="local-heading">
          <div className="shelf-title">
            <h2 id="local-heading">
              <Gamepad2 /> Play on GRames
            </h2>
            <button
              disabled={!titles.length}
              onClick={() =>
                navigate(
                  playLink(titles[Math.floor(Math.random() * titles.length)].id)
                )
              }
            >
              <Dices /> Surprise me
            </button>
          </div>
          <div className="filters">
            <select
              aria-label="Genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value as ClassicGenre)}
            >
              {CLASSIC_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g === "All" ? "All genres" : g}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={touch}
                onChange={(e) => setTouch(e.target.checked)}
              />{" "}
              Touch controls
            </label>
            {!key && previous && (
              <Link to={playLink(previous.id)}>
                Play again · {previous.title}
              </Link>
            )}
          </div>
          {titles.length ? (
            <ul className="library">
              {titles.map((game) => (
                <li key={game.id}>
                  <Link
                    to={playLink(game.id)}
                    className="game-card"
                    aria-label={"Play " + game.title}
                    style={{ "--ink": game.accentColor } as React.CSSProperties}
                  >
                    <div className="game-type">
                      <span>{game.genre}</span>
                      <time>{game.year}</time>
                    </div>
                    <div className="card-title">
                      <span aria-hidden="true">{game.emoji}</span>
                      <h3>{game.title}</h3>
                    </div>
                    <p>{game.description}</p>
                    <div className="play">
                      {game.touchFriendly ? (
                        <>
                          <Smartphone />
                          Touch friendly
                        </>
                      ) : (
                        <>
                          <MousePointer2 />
                          Desktop
                        </>
                      )}
                      <span>
                        <Play fill="currentColor" /> Play
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              No built-in games match.{" "}
              <button onClick={clearFilters}>Clear filters</button>
            </p>
          )}
        </section>
      )}
      {key && !directory && titles.length > 0 && coolmath}
      <div className="credits">
        <a href="/classics/LICENSES.md" target="_blank" rel="noreferrer">
          Game credits and licenses
        </a>
        <span>
          GRames is independent of Coolmath Games. Each game handles its own
          saves in this browser.
        </span>
      </div>
    </div>
  );
}
