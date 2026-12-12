import { useEffect, useState } from "react";

interface FlagImageProps {
  code: string;
  name: string;
  emoji: string;
  className?: string;
}

/**
 * Renders a crisp SVG flag from flagcdn with graceful fallback to Unicode emoji.
 */
export function FlagImage({ code, name, emoji, className = "" }: FlagImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [code]);

  if (failed) {
    return (
      <span
        role="img"
        aria-label={`Flag of ${name}`}
        className={`inline-flex items-center justify-center text-8xl select-none ${className}`}
      >
        {emoji}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/${code.toLowerCase()}.svg`}
      alt={`Flag of ${name}`}
      onError={() => setFailed(true)}
      className={`rounded-xl border border-white/15 object-cover shadow-2xl shadow-black/50 ${className}`}
      draggable={false}
    />
  );
}
