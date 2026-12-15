interface NowLineProps {
  label: string;
  /** Draw across a parent `relative` card at this fraction of its height (0..1). */
  overlayProgress?: number;
}

export function NowLine({ label, overlayProgress }: NowLineProps) {
  const overlay = overlayProgress !== undefined;

  return (
    <div
      className={
        overlay
          ? "pointer-events-none absolute left-0 right-0 z-20 flex items-center gap-1.5 px-1"
          : "flex items-center gap-2 py-1"
      }
      style={
        overlay
          ? { top: `${Math.min(92, Math.max(8, overlayProgress * 100))}%`, transform: "translateY(-50%)" }
          : undefined
      }
      role="separator"
      aria-label={`Current time ${label} Pacific`}
    >
      <span className="shrink-0 rounded bg-white/90 px-1 text-[10px] font-semibold uppercase tracking-wide text-red-600 shadow-sm">
        {label}
      </span>
      <span className="h-0.5 flex-1 bg-red-500" aria-hidden="true" />
      <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
    </div>
  );
}
