import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AppShell } from "~/components/AppShell";
import { HOMEBREW_ROMS } from "~/data/homebrew-roms";

describe("Public project information", () => {
  it("renders the source, license and contribution links before hydration", () => {
    const repo = "https://github.com/joshgrul/grames";
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ["/classics"] },
        createElement(AppShell, { children: "Arcade" })
      )
    );
    function linkIn(section: string, label: string, url: string) {
      const links = Array.from(section.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g));
      const link = links.find(([element]) => element.includes(label))?.[0];
      expect(link, label).toContain('href="' + url + '"');
      expect(link, label).toContain('rel="noopener noreferrer"');
      expect(link, label).toContain("opens in a new tab");
    }
    const header = html.split("</header>")[0];
    const footer = html.split("<footer")[1];
    linkIn(header, "Open source", repo);
    linkIn(footer, "View on GitHub", repo);
    linkIn(footer, "MIT License", repo + "/blob/master/LICENSE");
    linkIn(footer, "Contribute", repo + "/blob/master/CONTRIBUTING.md");
  });

  it("keeps the cartridge credits in sync with the in-game source links", () => {
    const rows = readFileSync("public/roms/LICENSES.md", "utf8").split("\n");
    for (const game of HOMEBREW_ROMS) {
      const filename = game.romPath.split("/").pop()!;
      const row = rows.find((line) => line.includes(filename));
      expect(row, game.id).toContain(game.repoUrl);
      expect(row, game.id).toContain(game.title);
    }
  });
});
