import { readdirSync } from "node:fs";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

// Vite copies public files even when Git ignores them.
if (
  readdirSync("public", { recursive: true }).some((file) =>
    /[.](bps|gba|sav)$/i.test(String(file))
  )
) {
  throw new Error("Keep local cartridges, patches and saves outside public/.");
}

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
});
