import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import { AppShell } from "~/components/AppShell";
import { buildHomeJsonLd, buildPageMeta } from "~/lib/seo";
import "./app.css";

export const meta: Route.MetaFunction = () =>
  buildPageMeta({
    title: "GRames 2027 — Free Browser Arcade, 3D FPS Aim Trainer & GBA Console",
    description:
      "Train your FPS aim in GRames Aim Trainer, convert exact inches/360° mouse sensitivity across 16 games, play 10 instant open-source GBA homebrew ROMs with speed/rewind mods and auto-save states, launch Pokemon FRLG+ 1.5.1, and enjoy 7 arcade games on grames.jogr.tech.",
    path: "/",
    jsonLd: buildHomeJsonLd(),
  });

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/icon.png", type: "image/png" },
  { rel: "apple-touch-icon", href: "/icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@600;700&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#070711" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#070711] text-slate-300">
      <img
        src="/icon.png"
        alt="Loading GRames"
        className="h-14 w-14 animate-pulse rounded-2xl"
      />
      <p className="font-display text-sm tracking-widest text-violet-300 uppercase">
        Loading GRames 2027...
      </p>
    </div>
  );
}

export default function App() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Game Over";
  let details = "An unexpected error occurred in the arcade.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404 — Level Not Found" : `Error ${error.status}`;
    details =
      error.status === 404
        ? "That arcade cabinet doesn't exist. Head back to the lobby to pick a game."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <div className="glass-panel w-full rounded-3xl p-8">
        <div className="text-5xl">🕹️</div>
        <h1 className="font-display mt-4 text-3xl font-bold text-white">
          {message}
        </h1>
        <p className="mt-2 text-sm text-slate-400">{details}</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Return to Arcade Lobby
        </Link>
        {stack && (
          <pre className="mt-6 max-h-60 w-full overflow-x-auto rounded-xl bg-black/50 p-4 text-left text-xs text-rose-300">
            <code>{stack}</code>
          </pre>
        )}
      </div>
    </main>
  );
}
