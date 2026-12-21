import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
  CLASSIC_GENRE_KEYS,
  CLASSIC_GENRES,
  FLASH_GAMES,
  FLASH_SHELF_PATH,
  filterClassicGames,
  getClassicGameById,
  getHostedCoolmathId,
  getPlayedClassicIds,
  markClassicPlayed,
  searchKey,
  type ClassicGameEntry,
  type ClassicGenre,
} from "~/data/classic-games";
import {
  COOLMATH_AZ_INCLUDED_COUNT,
  COOLMATH_GAMES,
  COOLMATH_GENRES,
  COOLMATH_SITEMAP_COUNT,
} from "~/data/coolmath";
import {
  COOLMATH_AZ_LISTING_COUNT,
  COOLMATH_DIRECTORY_PATH,
  COOLMATH_FEATURED,
  COOLMATH_LISTING_URL,
} from "~/data/coolmath-featured";
import { buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import { recordGamePlay } from "~/lib/storage";
import "./classics.css";

export function meta() {
  return buildPageMeta({
    title: "Web Classics | GRames",
    description:
      "Play Papa’s restaurant games, Jacksmith, 2048 and more web classics on GRames. Browse the official Coolmath Games directory.",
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
    "loading",
  );
  const [muted, setMuted] = useState(!sound.isEnabled());
  const [expanded, setExpanded] = useState(false);
  // A mute change must never navigate the frame or restart the game.
  const [source] = useState(game.entryPath + (muted ? "?muted=1" : ""));

  function syncAudio() {
    frame.current?.contentWindow?.postMessage(
      { type: "grames-classic-mute", muted },
      location.origin,
    );
  }

  useEffect(() => sound.subscribe(() => setMuted(!sound.isEnabled())), []);
  useEffect(syncAudio, [muted, status]);

  useEffect(() => {
    if (!game.flash) return;
    function handleFlashStatus(event: MessageEvent) {
      if (
        event.origin !== location.origin ||
        event.source !== frame.current?.contentWindow ||
        event.data?.type !== "grames-flash-status"
      ) return;
      if (event.data.status === "ready" || event.data.status === "error") {
        setStatus(event.data.status);
      }
    }
    window.addEventListener("message", handleFlashStatus);
    return () => window.removeEventListener("message", handleFlashStatus);
  }, [game.flash]);

  useEffect(() => {
    if (status !== "ready") return;
    frame.current?.focus({ preventScroll: true });
    if (!counted.current) {
      counted.current = true;
      markClassicPlayed(game.id);
      recordGamePlay("classics");
    }
  }, [game.id, status]);

  useEffect(() => {
    const stage = screen.current!;
    const iframe = frame.current!;
    const [minWidth, minHeight] = game.flash ? [1, 1] : minimumSize[game.id] ?? [300, 360];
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
      },
    );
    observer.observe(stage);
    const timer = window.setTimeout(
      () => setStatus((s) => (s === "loading" ? "error" : s)),
      game.flash ? 60000 : 25000,
    );
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [game.flash, game.id, reload]);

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
    if (game.flash) {
      const current = doc.documentElement.dataset.flashStatus;
      if (current === "ready" || current === "error") setStatus(current);
    } else {
      setStatus("ready");
    }
  }

  return (
    <div className="classics">
      <div className="cabinet" ref={shell} data-expanded={expanded}>
        <div className="controls">
          <Link to={back} aria-label="Back to classics" title="Back to classics">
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
            sandbox={game.allowGameLinks
              ? "allow-scripts allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox"
              : "allow-scripts allow-same-origin allow-modals"}
            allow={game.flash ? "autoplay" : undefined}
            referrerPolicy="no-referrer"
            onLoad={loaded}
            onError={() => setStatus("error")}
          />
        </div>
        <div className="instructions">
          {game.touchFriendly ? <Smartphone /> : <Keyboard />}
          <p role="status">
            {status === "loading" ? `Loading ${game.title}…` : status === "error" ? (
              <>
                The game couldn’t load. Try Reload or{" "}
                <a href={game.sourceUrl} target="_blank" rel="noreferrer">visit the game source</a>.
              </>
            ) : game.controls}
          </p>
        </div>
      </div>
      <div className="credits">
        <span>
          {game.creator}{game.year ? ` · ${game.year}` : ""}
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

const gamesPerPage = 48;
const titleInitials = ["0-9", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "Other"];
const titleOrder = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});
const indexedCoolmath = COOLMATH_GAMES.map((game) => ({
  ...game,
  key: searchKey(game.title),
})).sort((a, b) => titleOrder.compare(a.title, b.title));

function titleInitial(key: string) {
  const first = key.charAt(0).toUpperCase();
  if (/^[0-9]$/.test(first)) return "0-9";
  if (/^[A-Z]$/.test(first)) return first;
  return "Other";
}

function CoolmathLinks({
  games,
}: {
  games: readonly {
    url: string;
    title: string;
    availability?: "listed" | "unavailable";
  }[];
}) {
  return (
    <ul className="destinations">
      {games.map(({ url, title, availability }) => {
        const hosted = getHostedCoolmathId(url);
        return (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span>
                {title}
                {availability === "unavailable" && (
                  <small>Marked unavailable on Coolmath</small>
                )}
              </span>
              <ArrowUpRight aria-hidden="true" />
              <span className="sr-only">on Coolmath Games, opens in a new tab</span>
            </a>
            {hosted && (
              <Link
                className="hosted-link"
                to={`${FLASH_SHELF_PATH}&game=${hosted}`}
                aria-label={`Play ${title} on GRames`}
              >
                Play here <Play aria-hidden="true" />
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Classics() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [localQuery, setLocalQuery] = useState("");
  const [directorySearch, setDirectorySearch] = useState("");
  const [touch, setTouch] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const externalHeading = useRef<HTMLHeadingElement>(null);
  const focusResults = useRef(false);
  const selected = mounted && getClassicGameById(params.get("game") ?? "");
  const directory = mounted && params.get("shelf") === "coolmath";
  const flashShelf = mounted && params.get("shelf") === "flash";
  const savedQuery = params.get("q") ?? "";
  const query = directory ? directorySearch : localQuery;
  const genre =
    (mounted &&
      CLASSIC_GENRES.find(
        (item) => CLASSIC_GENRE_KEYS[item] === params.get("genre"),
      )) ||
    "All";
  const tag = directory
    ? COOLMATH_GENRES.find((item) => item === params.get("tag"))
    : undefined;
  const initial = directory
    ? titleInitials.find((item) => item === params.get("letter"))
    : undefined;
  const pageKey = directory ? params.get("page") : null;
  const browse = "/classics";
  const allLinks = query.trim()
    ? COOLMATH_DIRECTORY_PATH + "&" + new URLSearchParams({ q: query.trim() })
    : COOLMATH_DIRECTORY_PATH;

  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!selected) setRecent(getPlayedClassicIds());
  }, [selected]);
  useEffect(() => {
    setDirectorySearch(savedQuery);
  }, [savedQuery]);
  useEffect(() => {
    if (focusResults.current) {
      focusResults.current = false;
      externalHeading.current?.focus();
    }
  }, [pageKey, savedQuery]);

  if (selected)
    return (
      <Player
        key={selected.id}
        game={selected}
        back={directory ? allLinks : flashShelf ? FLASH_SHELF_PATH : browse}
      />
    );

  const key = searchKey(query);
  const titles = filterClassicGames(genre, query).filter(
    (game) => (!touch || game.touchFriendly) && (!flashShelf || game.flash),
  );
  const matches = indexedCoolmath.filter(
    (game) =>
      game.key.includes(key) &&
      (!tag || game.genres.includes(tag)) &&
      (!initial || titleInitial(game.key) === initial),
  );
  const pages = Math.max(1, Math.ceil(matches.length / gamesPerPage));
  const requestedPage = query === savedQuery ? Number(pageKey) : 1;
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, pages)
      : 1;
  const offset = (page - 1) * gamesPerPage;
  const external = directory
    ? matches.slice(offset, offset + gamesPerPage)
    : key
      ? matches.slice(0, COOLMATH_FEATURED.length)
      : COOLMATH_FEATURED;
  const previous = getClassicGameById(
    recent.find((id) => !flashShelf || getClassicGameById(id)?.flash) ?? "",
  );
  function playLink(id: string) {
    const search = new URLSearchParams({ game: id });
    if (directory) {
      search.set("shelf", "coolmath");
      if (query) search.set("q", query);
    } else if (flashShelf) {
      search.set("shelf", "flash");
    }
    return browse + "?" + search;
  }
  function updateParam(name: string, value: string, replace = false) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (directory && name !== "q") {
          if (query) next.set("q", query);
          else next.delete("q");
        }
        if (value) next.set(name, value);
        else next.delete(name);
        if (name !== "page") next.delete("page");
        return next;
      },
      { replace, preventScrollReset: true },
    );
  }
  function changeQuery(value: string) {
    if (directory) setDirectorySearch(value);
    else setLocalQuery(value);
  }
  function clearFilters() {
    setLocalQuery("");
    setDirectorySearch("");
    setTouch(false);
    setParams(directory ? { shelf: "coolmath" } : flashShelf ? { shelf: "flash" } : {}, {
      preventScrollReset: true,
    });
  }
  function changePage(next: number) {
    focusResults.current = true;
    updateParam("page", next > 1 ? String(next) : "");
  }

  const coolmath = (
    <section className="coolmath" aria-labelledby="external-heading">
      <div className="shelf-title">
        <h2 id="external-heading" ref={externalHeading} tabIndex={-1}>
          <ExternalLink />{" "}
          {directory ? "Coolmath Games directory" : "On Coolmath Games"}
        </h2>
        {!directory && (
          <Link to={allLinks}>
            {key ? "See all matches" : "Browse the directory"}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <p>
        Game titles open Coolmath in a new tab. Look for Play here to use the GRames version.
      </p>
      {directory && (
        <>
          <div className="filters directory-filters">
            <label htmlFor="coolmath-tag">Genre</label>
            <select
              id="coolmath-tag"
              value={tag ?? ""}
              onChange={(event) => updateParam("tag", event.target.value)}
            >
              <option value="">All genres</option>
              {COOLMATH_GENRES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <label htmlFor="coolmath-letter">Starts with</label>
            <select
              id="coolmath-letter"
              value={initial ?? ""}
              onChange={(event) => updateParam("letter", event.target.value)}
            >
              <option value="">Any letter</option>
              {titleInitials.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            {(key || tag || initial) && (
              <button type="button" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
          {matches.length > 0 && (
            <p className="directory-range" role="status">
              Showing {offset + 1} to {offset + external.length} of{" "}
              {matches.length.toLocaleString("en-US")}
            </p>
          )}
        </>
      )}
      {external.length > 0 ? (
        <CoolmathLinks games={external} />
      ) : (
        <p role="status">No Coolmath titles match.</p>
      )}
      {directory && pages > 1 && (
        <nav
          className="directory-pagination"
          aria-label="Coolmath directory pages"
        >
          <button
            type="button"
            disabled={page === 1}
            onClick={() => changePage(page - 1)}
          >
            <ChevronLeft aria-hidden="true" /> Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page === pages}
            onClick={() => changePage(page + 1)}
          >
            Next <ChevronRight aria-hidden="true" />
          </button>
        </nav>
      )}
      {directory && (
        <p className="directory-source">
          <a
            href={COOLMATH_LISTING_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Official A-Z listing <ArrowUpRight aria-hidden="true" />
          </a>
          <span>
            {COOLMATH_AZ_INCLUDED_COUNT.toLocaleString("en-US")} of{" "}
            {COOLMATH_AZ_LISTING_COUNT.toLocaleString("en-US")} A-Z entries
            {" · "}
            {COOLMATH_SITEMAP_COUNT} additional official game pages
          </span>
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
          {directory ? (
            <>
              Coolmath <span>Game Links</span>
            </>
          ) : flashShelf ? (
            <>Flash <span>Arcade</span></>
          ) : (
            <>
              Web <span>Classics</span>
            </>
          )}
        </h1>
        <p>
          {directory ? "Find a title by name, genre or first letter."
            : flashShelf ? "Play publisher-authorized Flash games in your browser."
            : "Revisit a school favorite or pick a new game for the last five minutes of class."}
        </p>
        <form
          className="find"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (directory) updateParam("q", query.trim(), true);
          }}
        >
          <label>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              placeholder="Search 2048, Run 3, Papa’s…"
              aria-label={
                directory
                  ? "Search the Coolmath directory"
                  : "Search games on GRames and Coolmath"
              }
            />
          </label>
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                changeQuery("");
                if (directory) updateParam("q", "", true);
              }}
            >
              <X />
            </button>
          )}
        </form>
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
          onClick={() => {
            setLocalQuery("");
            setTouch(false);
          }}
          aria-current={!directory && !flashShelf ? "page" : undefined}
        >
          Play here <b>{CLASSIC_GAMES.length}</b>
        </Link>
        <Link to={FLASH_SHELF_PATH} onClick={() => {
          setLocalQuery("");
          setTouch(false);
        }} aria-current={flashShelf ? "page" : undefined}>
          Flash <b>{FLASH_GAMES.length}</b>
        </Link>
        <Link
          to={COOLMATH_DIRECTORY_PATH}
          onClick={() => {
            setLocalQuery("");
            setTouch(false);
          }}
          aria-current={directory ? "page" : undefined}
        >
          Coolmath links <b>{COOLMATH_GAMES.length.toLocaleString("en-US")}</b>
          <ArrowUpRight />
        </Link>
      </nav>
      {key && !directory && (
        <p className="result" role="status">
          {titles.length} on GRames · {matches.length} on Coolmath
        </p>
      )}

      {directory && coolmath}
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
                  playLink(
                    titles[Math.floor(Math.random() * titles.length)].id,
                  ),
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
              onChange={(event) =>
                updateParam(
                  "genre",
                  CLASSIC_GENRE_KEYS[event.target.value as ClassicGenre],
                )
              }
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
                      {game.year && <time>{game.year}</time>}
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
      {!directory && !flashShelf && coolmath}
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
