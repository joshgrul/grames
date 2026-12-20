import type { MetaDescriptor } from "react-router";
import { GAMES } from "~/data/games";

export const SITE_URL = "https://grames.jogr.tech";
export const SITE_NAME = "GRames 2027";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-card.png`;
export const AUTHOR_NAME = "Joshua Grullon";

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  keywords?: string;
  jsonLd?: Record<string, unknown>;
}

export function canonicalUrlFor(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? `${SITE_URL}/` : `${SITE_URL}${normalized}`;
}

export function buildPageMeta({
  title,
  description,
  path,
  keywords,
  jsonLd,
}: PageMetaInput): MetaDescriptor[] {
  const url = canonicalUrlFor(path);
  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { name: "author", content: AUTHOR_NAME },
    { name: "robots", content: "index, follow, max-image-preview:large" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "en_US" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: DEFAULT_OG_IMAGE },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "GRames 2027 — Modern Web Arcade & Pokemon FRLG+ 1.5.1 GBA Console",
    },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: DEFAULT_OG_IMAGE },
  ];

  if (keywords) {
    descriptors.push({ name: "keywords", content: keywords });
  }

  if (jsonLd) {
    descriptors.push({ "script:ld+json": jsonLd });
  }

  return descriptors;
}

export function buildHomeJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: ["GRames", "Grames Arcade"],
        url: `${SITE_URL}/`,
        description:
          "Free modern browser arcade featuring open-source 2010s classics and a directory of Coolmath favorites, GRames 3D FPS Aim Trainer, an Inches/360° FPS Sensitivity Calculator across 16 games, a 10-ROM instant-play GBA Homebrew Arcade with speed mods and auto-save states, a separate Pokemon FRLG+ 1.5.1 handheld launcher, and 7 instant-play mini-games.",
        inLanguage: "en-US",
        author: {
          "@type": "Person",
          name: AUTHOR_NAME,
          url: "https://github.com/joshgrul",
        },
      },
      {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#games`,
        name: "GRames 2027 Arcade Lineup",
        numberOfItems: GAMES.length,
        itemListElement: GAMES.map((game, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: canonicalUrlFor(game.path),
          name: game.title,
          description: game.description,
        })),
      },
    ],
  };
}

export function buildGameJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  genre: string;
  playMode?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: opts.name,
    description: opts.description,
    url: canonicalUrlFor(opts.path),
    image: DEFAULT_OG_IMAGE,
    genre: opts.genre,
    applicationCategory: "Game",
    operatingSystem: "Web Browser",
    gamePlatform: "Web Browser",
    playMode: opts.playMode ?? "SinglePlayer",
    inLanguage: "en-US",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: AUTHOR_NAME,
      url: "https://github.com/joshgrul",
    },
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
  };
}
