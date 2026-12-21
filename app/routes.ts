import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("aim", "routes/aim/aim.tsx"),
  route("sensitivity", "routes/sensitivity/sensitivity.tsx"),
  route("homebrew", "routes/homebrew/homebrew.tsx"),
  route("classics", "routes/classics/classics.tsx"),
  route("multiplayer", "routes/multiplayer/multiplayer.tsx"),
  route("comet-courier", "routes/comet-courier/comet-courier.tsx"),
  route("frlg", "routes/frlg/frlg.tsx"),
  route("stats", "routes/stats.tsx"),
  route("memory", "routes/memory/memory.tsx"),
  route("flaggame", "routes/flaggame/flaggame.tsx"),
  route("country", "routes/country/country.tsx"),
  route("simon", "routes/simon/simon.tsx"),
  route("whogoesfirst", "routes/whogoesfirst/whogoesfirst.tsx"),
  route("reflex", "routes/reflex/reflex.tsx"),
  route("2048", "routes/game2048/game2048.tsx"),
] satisfies RouteConfig;
