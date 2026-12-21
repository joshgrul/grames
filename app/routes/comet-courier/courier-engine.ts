export const BOARD_SIZE = 6;

export type Direction = "up" | "left" | "wait" | "right" | "down";
type FlightOutcome = "flying" | "crashed" | "delivered";

export interface Flight {
  position: number;
  moves: number;
  cargo: boolean;
  outcome: FlightOutcome;
}

interface Route {
  name: string;
  launch: number;
  cargo: number;
  dock: number;
  rocks: readonly number[];
  patrols: readonly (readonly number[])[];
}

interface StoredRoute {
  flight: Flight;
  best: number | null;
}

export interface CourierProgress {
  selected: number;
  routes: StoredRoute[];
}

function cell(column: number, row: number): number {
  return row * BOARD_SIZE + column;
}

function rowTrack(row: number, columns: readonly number[]): number[] {
  return columns.map((column) => cell(column, row));
}

export const ROUTES: readonly Route[] = [
  {
    name: "Moonpost",
    launch: cell(0, 5),
    cargo: cell(2, 3),
    dock: cell(5, 0),
    rocks: [cell(1, 1), cell(3, 4), cell(4, 1)],
    patrols: [rowTrack(2, [0, 1, 2, 3, 4, 5])],
  },
  {
    name: "Twin Tails",
    launch: cell(0, 0),
    cargo: cell(4, 3),
    dock: cell(5, 5),
    rocks: [
      cell(1, 1),
      cell(2, 1),
      cell(3, 1),
      cell(4, 1),
      cell(2, 3),
      cell(3, 4),
      cell(1, 4),
      cell(4, 4),
    ],
    patrols: [rowTrack(2, [4, 5, 0, 1, 2, 3]), rowTrack(5, [3, 2, 1, 0, 5, 4])],
  },
  {
    name: "Night Shift",
    launch: cell(0, 5),
    cargo: cell(5, 0),
    dock: cell(5, 5),
    rocks: [
      cell(1, 5),
      cell(3, 5),
      cell(2, 3),
      cell(4, 3),
      cell(1, 1),
      cell(3, 1),
    ],
    patrols: [
      rowTrack(4, [1, 2, 3, 4, 5, 0]),
      rowTrack(2, [4, 3, 2, 1, 0, 5]),
      rowTrack(0, [5, 0, 1, 2, 3, 4]),
    ],
  },
];

const OFFSETS: Record<Direction, readonly [number, number]> = {
  up: [0, -1],
  left: [-1, 0],
  wait: [0, 0],
  right: [1, 0],
  down: [0, 1],
};

const STORAGE_KEY = "grames.comet-courier.v1";

export function createFlight(route: Route): Flight {
  return { position: route.launch, moves: 0, cargo: false, outcome: "flying" };
}

export function createProgress(): CourierProgress {
  return {
    selected: 0,
    routes: ROUTES.map((route) => ({
      flight: createFlight(route),
      best: null,
    })),
  };
}

export function cometPositions(route: Route, turn: number): number[] {
  return route.patrols.map((track) => track[turn % track.length]);
}

export function moveFlight(
  route: Route,
  flight: Flight,
  direction: Direction
): Flight {
  if (flight.outcome !== "flying") return flight;
  const [dc, dr] = OFFSETS[direction];
  const column = (flight.position % BOARD_SIZE) + dc;
  const row = Math.floor(flight.position / BOARD_SIZE) + dr;
  if (column < 0 || column >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE)
    return flight;

  const position = cell(column, row);
  if (route.rocks.includes(position)) return flight;

  const moves = flight.moves + 1;
  const cargo = flight.cargo || position === route.cargo;
  const outcome = cometPositions(route, moves).includes(position)
    ? "crashed"
    : cargo && position === route.dock
    ? "delivered"
    : "flying";
  return { position, moves, cargo, outcome };
}

function restoredRoute(candidate: unknown, route: Route): StoredRoute {
  const fallback = { flight: createFlight(route), best: null };
  if (!candidate || typeof candidate !== "object") return fallback;
  const { flight, best } = candidate as Partial<StoredRoute>;
  const bestMoves =
    typeof best === "number" && Number.isSafeInteger(best) && best > 0
      ? best
      : null;
  if (
    !flight ||
    !Number.isInteger(flight.position) ||
    flight.position < 0 ||
    flight.position >= BOARD_SIZE ** 2 ||
    route.rocks.includes(flight.position) ||
    !Number.isSafeInteger(flight.moves) ||
    flight.moves < 0 ||
    typeof flight.cargo !== "boolean" ||
    !["flying", "crashed", "delivered"].includes(flight.outcome)
  )
    return { ...fallback, best: bestMoves };

  return { flight, best: bestMoves };
}

export function loadProgress(storage: Storage): CourierProgress {
  try {
    const saved = JSON.parse(
      storage.getItem(STORAGE_KEY) ?? "null"
    ) as Partial<CourierProgress> | null;
    if (!saved || !Array.isArray(saved.routes)) return createProgress();
    const selected = saved.selected ?? 0;
    return {
      selected:
        Number.isInteger(selected) && selected >= 0 && selected < ROUTES.length
          ? selected
          : 0,
      routes: ROUTES.map((route, index) =>
        restoredRoute(saved.routes?.[index], route)
      ),
    };
  } catch {
    return createProgress();
  }
}

export function saveProgress(
  storage: Storage,
  progress: CourierProgress
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // The current flight stays playable when browser storage is unavailable.
  }
}
