/**
 * The Morning Ice Picks mark: a sun clearing the horizon of a sheet of ice.
 * Green sun (the "goal light"), ink horizon and ice lines.
 */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <rect x="1" y="1" width="30" height="30" rx="8" className="fill-ink" />
      <path d="M8 18a8 8 0 0 1 16 0z" className="fill-goal" />
      <path d="M5.5 18h21" className="stroke-bg" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 22h14M12.5 25.5h7" className="stroke-bg" strokeWidth="1.75" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark className={compact ? "h-7 w-7" : "h-8 w-8"} />
      <span className={`whitespace-nowrap font-display leading-none text-ink ${compact ? "text-lg" : "text-xl"}`}>Morning Ice Picks</span>
    </span>
  );
}
