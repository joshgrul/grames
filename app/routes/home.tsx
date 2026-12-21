import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Brain,
  Compass,
  Cpu,
  Crosshair,
  Dices,
  Flag,
  Gamepad2,
  Hexagon,
  Layers,
  Monitor,
  Play,
  Puzzle,
  Rocket,
  Ruler,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { CLASSIC_GAMES, FLASH_SHELF_PATH, getPlayedClassicIds } from "~/data/classic-games";
import {
  COOLMATH_DIRECTORY_PATH,
  COOLMATH_FEATURED,
  COOLMATH_LISTING_COUNT,
} from "~/data/coolmath-featured";
import { GAMES } from "~/data/games";
import { HOMEBREW_ROMS } from "~/data/homebrew-roms";
import { listAllSavedStateSummaries } from "~/lib/emulator-state-vault";
import { loadStoredCartridge } from "~/lib/rom-vault";
import { buildHomeJsonLd, buildPageMeta } from "~/lib/seo";
import { sound } from "~/lib/sound";
import {
  ACHIEVEMENTS,
  createDefaultStats,
  getBestSummaryForGame,
  loadStats,
  subscribeStats,
  type PlayerStats,
} from "~/lib/storage";
import "./home.css";

export function meta() {
  return buildPageMeta({
    title: "GRames 2027 | Browser Arcade & Coolmath Games Directory",
    description:
      "Play Papa’s games, open-source web classics, GRames originals and GBA homebrew. Browse official Coolmath Games links by genre.",
    path: "/",
    keywords:
      "GRames, browser arcade, browser games, Coolmath Games directory, 2010s web games, Comet Courier, GRames Aim Trainer, GBA homebrew",
    jsonLd: buildHomeJsonLd(),
  });
}

const genres = [
  { id: "all", label: "All classics", icon: Monitor, color: "mint" },
  { id: "puzzle", label: "Puzzle", icon: Puzzle, color: "violet" },
  { id: "arcade", label: "Arcade", icon: Gamepad2, color: "rose" },
  { id: "strategy", label: "Strategy", icon: Brain, color: "lime" },
  { id: "racing", label: "Racing", icon: Flag, color: "sky" },
  { id: "adventure", label: "Adventure", icon: Compass, color: "amber" },
];

const featuredTiles = [
  {
    title: "Papa's Freezeria",
    path: `${FLASH_SHELF_PATH}&game=papas-freezeria`,
    category: "Flash · Restaurant",
    icon: Sparkles,
    color: "rose",
    art: "stars",
  },
  {
    title: "Jacksmith",
    path: `${FLASH_SHELF_PATH}&game=jacksmith`,
    category: "Flash · Strategy",
    icon: Flag,
    color: "amber",
    art: "blocks",
  },
  {
    title: "Neon 2048",
    path: "/2048",
    category: "Puzzle",
    icon: Layers,
    color: "violet",
    art: "numbers",
  },
  {
    title: "Memory Flip",
    path: "/memory",
    category: "Memory",
    icon: Brain,
    color: "sky",
    art: "cards",
  },
  {
    title: "Hextris",
    path: "/classics?game=hextris",
    category: "Arcade",
    icon: Hexagon,
    color: "rose",
    art: "hexagons",
  },
  {
    title: "Reflex Arena",
    path: "/reflex",
    category: "Reaction",
    icon: Zap,
    color: "mint",
    art: "target",
  },
  {
    title: "HexGL",
    path: "/classics?game=hexgl",
    category: "Racing",
    icon: Flag,
    color: "amber",
    art: "racing",
  },
  {
    title: "0h h1",
    path: "/classics?game=0hh1",
    category: "Logic",
    icon: Puzzle,
    color: "sky",
    art: "grid",
  },
  {
    title: "A Dark Room",
    path: "/classics?game=adarkroom",
    category: "Strategy",
    icon: Sparkles,
    color: "rose",
    art: "stars",
  },
  {
    title: "Tower Building",
    path: "/classics?game=tower-game",
    category: "Arcade",
    icon: Layers,
    color: "lime",
    art: "blocks",
  },
];

const playablePaths = [
  ...GAMES.filter(
    (game) => !["/classics", "/sensitivity", "/frlg"].includes(game.path)
  ).map((game) => game.path),
  ...CLASSIC_GAMES.map(({ id }) => `/classics?game=${id}`),
];
const originalExtras = GAMES.filter((game) =>
  ["/flaggame", "/country", "/simon", "/whogoesfirst"].includes(game.path)
);

export default function Home() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<PlayerStats>(() => createDefaultStats());
  const [cachedCartName, setCachedCartName] = useState<string | null>(null);
  const [homebrewSavedCount, setHomebrewSavedCount] = useState(0);
  const [classicsPlayedCount, setClassicsPlayedCount] = useState(0);

  useEffect(() => {
    setStats(loadStats());
    setClassicsPlayedCount(getPlayedClassicIds().length);
    const unsubscribe = subscribeStats(() => setStats(loadStats()));
    loadStoredCartridge().then((cart) => {
      if (cart) setCachedCartName(cart.name);
    });
    listAllSavedStateSummaries().then((rows) => {
      const savedGames = new Set(
        rows.filter((row) => row.slot === "auto").map((row) => row.gameId)
      );
      setHomebrewSavedCount(savedGames.size);
    });
    return unsubscribe;
  }, []);

  function launchRandomGame() {
    sound.playClick();
    const path =
      playablePaths[Math.floor(Math.random() * playablePaths.length)];
    navigate(path);
  }

  return (
    <div className="arcade-home">
      <section className="arcade-hero" aria-labelledby="arcade-title">
        <div className="arcade-hero-copy">
          <p className="arcade-kicker">
            <Gamepad2 aria-hidden="true" /> Browser games
          </p>
          <h1 id="arcade-title">
            GRames <span>Arcade</span>
          </h1>
          <p className="arcade-intro">
            Play original games and web classics, or find a favorite in the
            Coolmath Games directory.
          </p>
          <div className="arcade-actions">
            <a
              href="#play-on-grames"
              className="arcade-button arcade-button-primary"
              onClick={() => sound.playClick()}
            >
              Play on GRames <ArrowDown aria-hidden="true" />
            </a>
            <Link to="/multiplayer" className="arcade-button arcade-button-secondary">
              Play with friends <Users aria-hidden="true" />
            </Link>
            <Link to={FLASH_SHELF_PATH} className="arcade-button arcade-button-secondary">
              Flash Arcade <ArrowRight aria-hidden="true" />
            </Link>
            <Link
              to={COOLMATH_DIRECTORY_PATH}
              className="arcade-button arcade-button-secondary"
              onClick={() => sound.playClick()}
            >
              Browse Coolmath <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
        <Link
          to="/comet-courier"
          className="arcade-feature"
          onClick={() => sound.playClick()}
        >
          <div className="arcade-orbit-art" aria-hidden="true">
            <span className="arcade-planet" />
            <span className="arcade-orbit arcade-orbit-first" />
            <span className="arcade-orbit arcade-orbit-second" />
            <span className="arcade-ship">
              <Rocket />
            </span>
            <span className="arcade-star arcade-star-first">✦</span>
            <span className="arcade-star arcade-star-second">✧</span>
            <span className="arcade-star arcade-star-third">✦</span>
          </div>
          <div className="arcade-feature-content">
            <div>
              <span className="arcade-feature-caption">Featured game</span>
              <h2>Comet Courier</h2>
            </div>
            <span className="arcade-feature-play">
              Play <Play aria-hidden="true" />
            </span>
          </div>
        </Link>
      </section>

      <nav className="arcade-genre" aria-label="Browse web classics by genre">
        {genres.map(({ id, label, icon: Icon, color }) => (
          <Link
            key={id}
            to={id === "all" ? "/classics" : `/classics?genre=${id}`}
            data-color={color}
            onClick={() => sound.playClick()}
          >
            <Icon aria-hidden="true" /> {label}
          </Link>
        ))}
      </nav>

      <section
        id="play-on-grames"
        aria-labelledby="play-heading"
        className="arcade-section"
      >
        <header className="arcade-section-heading">
          <div>
            <h2 id="play-heading">Play on GRames</h2>
          </div>
          <button
            className="arcade-button arcade-button-secondary"
            type="button"
            onClick={launchRandomGame}
          >
            <Dices aria-hidden="true" /> Surprise me
          </button>
        </header>
        <div className="arcade-tiles">
          {featuredTiles.map(
            ({ title, path, category, icon: Icon, color, art }) => {
              const original = GAMES.find((game) => game.path === path);
              const best =
                original && getBestSummaryForGame(stats, original.id);
              return (
                <Link
                  key={path}
                  to={path}
                  className="arcade-tile"
                  onClick={() => sound.playClick()}
                >
                  <div
                    className="arcade-tile-art"
                    data-color={color}
                    data-art={art}
                    aria-hidden="true"
                  >
                    <span>
                      <Icon />
                    </span>
                  </div>
                  <div className="arcade-tile-caption">
                    <div>
                      <h3>{title}</h3>
                      <p>{best || category}</p>
                    </div>
                    <ArrowRight aria-hidden="true" />
                  </div>
                </Link>
              );
            }
          )}
        </div>
        <Link
          to="/classics"
          className="arcade-text-link"
          onClick={() => sound.playClick()}
        >
          Explore all {CLASSIC_GAMES.length} web classics{" "}
          <ArrowRight aria-hidden="true" />
          {classicsPlayedCount > 0 && (
            <small>{classicsPlayedCount} tried</small>
          )}
        </Link>
      </section>

      <section
        aria-labelledby="coolmath-heading"
        className="arcade-section arcade-directory"
      >
        <header className="arcade-section-heading">
          <div>
            <h2 id="coolmath-heading">
              <Monitor aria-hidden="true" /> Coolmath Games directory
            </h2>
            <p>
              {COOLMATH_LISTING_COUNT.toLocaleString("en-US")} official game
              links. These favorites open on Coolmath Games.
            </p>
          </div>
          <Link
            to={COOLMATH_DIRECTORY_PATH}
            className="arcade-button arcade-button-directory"
            onClick={() => sound.playClick()}
          >
            Search the directory <ArrowRight aria-hidden="true" />
          </Link>
        </header>
        <div className="arcade-favorites">
          {COOLMATH_FEATURED.map(({ title, url }) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${title} on Coolmath Games (opens in a new tab)`}
            >
              <span>{title}</span>
              <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      <section aria-labelledby="more-heading" className="arcade-section">
        <header className="arcade-section-heading">
          <div>
            <h2 id="more-heading">More from GRames</h2>
            <p>More originals, two GBA consoles and FPS tools.</p>
          </div>
          <Link to="/stats" className="arcade-button arcade-button-secondary">
            <Trophy aria-hidden="true" /> Trophies{" "}
            {stats.unlockedAchievements.length}/{ACHIEVEMENTS.length}
          </Link>
        </header>
        <div className="arcade-more">
          <Link to="/aim" onClick={() => sound.playClick()}>
            <Crosshair aria-hidden="true" />
            <span>
              <strong>GRames Aim Trainer</strong>
              <small>3D aim drills</small>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link to="/sensitivity" onClick={() => sound.playClick()}>
            <Ruler aria-hidden="true" />
            <span>
              <strong>Inches/360° Calculator</strong>
              <small>FPS sensitivity and DPI</small>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link to="/homebrew" onClick={() => sound.playClick()}>
            <Cpu aria-hidden="true" />
            <span>
              <strong>GBA Homebrew Arcade</strong>
              <small>
                {homebrewSavedCount > 0
                  ? `${homebrewSavedCount} saved to resume`
                  : `${HOMEBREW_ROMS.length} games ready to play`}
              </small>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link to="/frlg" onClick={() => sound.playClick()}>
            <Gamepad2 aria-hidden="true" />
            <span>
              <strong>FRLG+ Handheld</strong>
              <small>
                {cachedCartName
                  ? "Resume your cartridge"
                  : "Bring your own cartridge"}
              </small>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
          {originalExtras.map((game) => (
            <Link
              key={game.id}
              to={game.path}
              onClick={() => sound.playClick()}
            >
              <span className="arcade-more-emoji" aria-hidden="true">
                {game.emoji}
              </span>
              <span>
                <strong>{game.title}</strong>
                <small>
                  {getBestSummaryForGame(stats, game.id) || game.category}
                </small>
              </span>
              <ArrowRight aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
