import type { CalendarEvent } from "../types/events";
import { gymColor } from "../lib/colors";
import { eventStyle, formatClockTime, formatTimeRange } from "../lib/eventDisplay";
import { eventHeightFromDuration, HOUR_EVENT_HEIGHT } from "../lib/eventTime";
import { NowLine } from "./NowLine";

interface EventChipProps {
  event: CalendarEvent;
  onClick: () => void;
  fullWidth?: boolean;
  /** Mobile list: fixed ~1hr height for non-past chips; larger past titles. */
  uniformHeight?: boolean;
  /** Ended events: compact gray card above the Pacific now-line. */
  past?: boolean;
  /** When set, draw the Pacific now-line across this in-progress card. */
  nowOverlay?: { label: string; progress: number };
}

export function EventChip({
  event,
  onClick,
  fullWidth = false,
  uniformHeight = false,
  past = false,
  nowOverlay,
}: EventChipProps) {
  const style = eventStyle(event);
  const usesApiColors = Boolean(event.backgroundColor && event.textColor);
  const height = eventHeightFromDuration(event.start, event.end);
  const chipMinHeight = uniformHeight
    ? HOUR_EVENT_HEIGHT
    : fullWidth
      ? Math.max(height, 56)
      : height;
  const showDetails = !past && (fullWidth || chipMinHeight >= 56);

  if (past) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group relative text-left rounded px-2 py-0.5 hover:bg-gray-200 transition-colors overflow-hidden flex items-baseline gap-1.5 bg-gray-100 ${
          fullWidth ? "w-full" : "w-fit max-w-full"
        }`}
        style={{
          border: "none",
          borderLeft: `4px solid ${gymColor(event.gymKey)}`,
        }}
        aria-label={`Past event: ${event.title}`}
      >
        <span className="text-[9px] italic leading-tight shrink-0 text-gray-700">
          {formatClockTime(event.start)}
        </span>
        <span
          className={`font-semibold leading-tight line-clamp-1 min-w-0 text-gray-800 ${
            uniformHeight ? "text-xs" : "text-[10px]"
          }`}
        >
          {event.title}
        </span>
      </button>
    );
  }

  const mutedStyle = {
    color: style.muted,
    opacity: usesApiColors ? 0.85 : 1,
  } as const;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative text-left rounded-md px-2.5 py-1.5 hover:brightness-95 transition-all overflow-hidden flex flex-col gap-0.5 ${
        fullWidth ? "w-full" : "w-fit max-w-full"
      }`}
      style={{
        backgroundColor: style.bg,
        color: style.text,
        border: "none",
        borderLeft: `8px solid ${gymColor(event.gymKey)}`,
        minHeight: chipMinHeight,
      }}
    >
      {nowOverlay ? (
        <NowLine label={nowOverlay.label} overlayProgress={nowOverlay.progress} />
      ) : null}
      <img
        src={`/gyms/${event.gymKey}-icon.png`}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        style={{ opacity: 0.12 }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 py-1 px-2 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity duration-150 truncate z-10"
        style={{ backgroundColor: gymColor(event.gymKey) }}
      >
        {event.gymName}
      </div>
      {uniformHeight ? (
        <>
          <div className="relative z-[1] flex items-baseline justify-between gap-2">
            <div className="text-[10px] italic leading-snug shrink-0" style={mutedStyle}>
              {formatTimeRange(event.start, event.end)}
            </div>
            {event.capacity ? (
              <div
                className="text-[10px] leading-snug italic font-medium line-clamp-1 text-right shrink-0 max-w-[45%]"
                style={mutedStyle}
              >
                {event.capacity}
              </div>
            ) : null}
          </div>
          <div className="relative z-[1] flex items-baseline justify-between gap-2 min-w-0">
            <div className="text-xs font-semibold leading-snug line-clamp-2 min-w-0 flex-1">
              {event.title}
            </div>
            {event.instructor ? (
              <div
                className="text-[10px] leading-snug line-clamp-1 text-right shrink-0 max-w-[40%]"
                style={{ opacity: usesApiColors ? 0.85 : 0.9 }}
              >
                {event.instructor}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <div className="text-[10px] italic leading-snug shrink-0" style={mutedStyle}>
            {formatTimeRange(event.start, event.end)}
          </div>
          <div className="text-xs font-semibold leading-snug line-clamp-2 pr-1">{event.title}</div>
          {showDetails && event.instructor && (
            <div
              className="text-[10px] leading-snug line-clamp-1 pr-1"
              style={{ opacity: usesApiColors ? 0.85 : 0.9 }}
            >
              {event.instructor}
            </div>
          )}
          {showDetails && event.capacity && (
            <div className="text-[10px] leading-snug italic font-medium line-clamp-1" style={mutedStyle}>
              {event.capacity}
            </div>
          )}
        </>
      )}
    </button>
  );
}
