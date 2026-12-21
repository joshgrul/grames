import { describe, expect, it } from "vitest";
import {
  ROUTES,
  cometPositions,
  createFlight,
  createProgress,
  loadProgress,
  moveFlight,
  saveProgress,
  type Direction,
} from "../app/routes/comet-courier/courier-engine";

const DIRECTIONS: Direction[] = ["up", "left", "right", "down", "wait"];

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear() {
      items.clear();
    },
    getItem(key) {
      return items.get(key) ?? null;
    },
    key(index) {
      return [...items.keys()][index] ?? null;
    },
    removeItem(key) {
      items.delete(key);
    },
    setItem(key, value) {
      items.set(key, value);
    },
  };
}

describe("Comet Courier", () => {
  it("keeps the clock still when movement is blocked", () => {
    const route = ROUTES[0];
    const flight = createFlight(route);
    expect(moveFlight(route, flight, "left")).toBe(flight);
    const beneathRock = { ...flight, position: 33 };
    expect(moveFlight(route, beneathRock, "up")).toBe(beneathRock);
  });

  it("advances the comet when waiting and resolves a hit at the marked tile", () => {
    const route = ROUTES[0];
    const flight = createFlight(route);
    expect(moveFlight(route, flight, "wait")).toMatchObject({
      position: flight.position,
      moves: 1,
    });
    const [danger] = cometPositions(route, 1);
    const crashed = moveFlight(
      route,
      { ...flight, position: danger + 6 },
      "up"
    );
    expect(crashed).toMatchObject({
      position: danger,
      moves: 1,
      outcome: "crashed",
    });
    expect(moveFlight(route, crashed, "right")).toBe(crashed);
  });

  it.each(ROUTES.map((route) => [route.name, route] as const))(
    "has a cargo delivery path through %s",
    (_name, route) => {
      const queue = [createFlight(route)];
      const visited = new Set<string>();
      let finished = false;
      for (const flight of queue) {
        if (flight.outcome === "delivered") {
          expect(flight.cargo).toBe(true);
          expect(flight.position).toBe(route.dock);
          expect(moveFlight(route, flight, "wait")).toBe(flight);
          finished = true;
          break;
        }
        const phase = route.patrols
          .map((track) => flight.moves % track.length)
          .join(",");
        const fingerprint = `${flight.position}:${flight.cargo}:${phase}`;
        if (visited.has(fingerprint)) continue;
        visited.add(fingerprint);
        for (const direction of DIRECTIONS) {
          const next = moveFlight(route, flight, direction);
          if (next !== flight && next.outcome !== "crashed") queue.push(next);
        }
      }
      expect(finished).toBe(true);
    }
  );

  it("restores an in-progress route and records without changing other storage", () => {
    const storage = memoryStorage();
    storage.setItem("other-game", "unchanged");
    const progress = createProgress();
    progress.selected = 1;
    progress.routes[0].best = 10;
    progress.routes[1].flight = moveFlight(
      ROUTES[1],
      progress.routes[1].flight,
      "down"
    );
    saveProgress(storage, progress);

    expect(loadProgress(storage)).toEqual(progress);
    expect(storage.getItem("other-game")).toBe("unchanged");
    storage.setItem("grames.comet-courier.v1", "bad JSON");
    expect(loadProgress(storage)).toEqual(createProgress());
  });
});
