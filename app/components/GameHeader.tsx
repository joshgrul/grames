import { ArrowLeft, Keyboard, Trophy } from "lucide-react";
import { Link } from "react-router";
import type { ReactNode } from "react";

interface GameHeaderProps {
  title: string;
  subtitle: string;
  emoji: string;
  badge?: string;
  bestLabel?: string | null;
  controlsHint?: string;
  actions?: ReactNode;
}

export function GameHeader({
  title,
  subtitle,
  emoji,
  badge,
  bestLabel,
  controlsHint,
  actions,
}: GameHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3.5">
        <Link
          to="/"
          aria-label="Back to Grames Arcade"
          className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-300 transition hover:border-violet-400/50 hover:bg-violet-500/15 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-2xl leading-none" aria-hidden="true">
              {emoji}
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            {badge && (
              <span className="rounded-full border border-violet-400/35 bg-violet-500/15 px-2.5 py-0.5 text-xs font-medium text-violet-200">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {controlsHint && (
          <div className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 md:inline-flex">
            <Keyboard className="h-3.5 w-3.5 text-slate-400" />
            <span>{controlsHint}</span>
          </div>
        )}
        {bestLabel && (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 font-mono-num">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            <span>{bestLabel}</span>
          </div>
        )}
        {actions}
      </div>
    </div>
  );
}
