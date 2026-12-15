import type { CalendarEvent } from "../types/events";
import { gymColor } from "../lib/colors";
import { eventStyle, formatTimeRange } from "../lib/eventDisplay";
import { eventHeightFromDuration, MOBILE_LIST_CHIP_HEIGHT } from "../lib/eventTime";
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
    ? MOBILE_LIST_CHIP_HEIGHT
    : fullWidth
      ? Math.max(height, 56)
      : height;
  const showDetails = !past && (fullWidth || chipMinHeight >= 56);

  if (past) {
    const timeRange = formatTimeRange(event.start, event.end);
    // Desktop: time, title, instructor all left. Mobile list: title+instructor left, time right.
    if (!uniformHeight) {
      return (
        <button
          type="button"
          onClick={onClick}
          className={`group relative text-left rounded px-2 py-0.5 md:hover:bg-gray-200 md:transition-colors overflow-hidden flex flex-col gap-px bg-gray-100 ${
            fullWidth ? "w-full" : "w-fit max-w-full"
          }`}
          style={{
            border: "none",
            borderLeft: `4px solid ${gymColor(event.gymKey)}`,
          }}
          aria-label={`Past event: ${event.title}`}
        >
          <span className="block text-[9px] italic leading-tight text-gray-600 tabular-nums">
            {timeRange}
          </span>
          <span className="block text-[10px] font-semibold leading-tight line-clamp-1 text-gray-800">
            {event.title}
          </span>
          {event.instructor ? (
            <span className="block text-[9px] leading-tight line-clamp-1 text-gray-600">
              {event.instructor}
            </span>
          ) : null}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={onClick}
        className={`group relative text-left rounded px-2 py-0.5 md:hover:bg-gray-200 md:transition-colors overflow-hidden flex items-center justify-between gap-2 bg-gray-100 ${
          fullWidth ? "w-full" : "w-fit max-w-full"
        }`}
        style={{
          border: "none",
          borderLeft: `4px solid ${gymColor(event.gymKey)}`,
        }}
        aria-label={`Past event: ${event.title}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold leading-tight line-clamp-1 text-gray-800">
            {event.title}
          </span>
          {event.instructor ? (
            <span className="block text-[10px] leading-tight line-clamp-1 text-gray-600">
              {event.instructor}
            </span>
          ) : null}
        </span>
        <span className="shrink-0 text-right text-xs italic leading-tight text-gray-600 tabular-nums">
          {timeRange}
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
      className={`group relative text-left rounded-md md:hover:brightness-95 md:transition-all overflow-hidden flex flex-col ${
        uniformHeight ? "px-2 py-1 gap-px" : "px-2.5 py-1.5 gap-0.5"
      } ${fullWidth ? "w-full" : "w-fit max-w-full"}`}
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
        className="absolute bottom-0 left-0 right-0 py-1 px-2 text-[10px] font-semibold text-white opacity-0 md:group-hover:opacity-100 md:transition-opacity md:duration-150 truncate z-10"
        style={{ backgroundColor: gymColor(event.gymKey) }}
      >
        {event.gymName}
      </div>
      {uniformHeight ? (
        <>
          <div className="relative z-[1] flex items-baseline justify-between gap-2 min-w-0">
            <div className="text-sm font-semibold leading-tight line-clamp-2 min-w-0 flex-1">
              {event.title}
            </div>
            {event.capacity ? (
              <div
                className="text-xs leading-tight italic font-medium line-clamp-1 text-right shrink-0 max-w-[45%]"
                style={mutedStyle}
              >
                {event.capacity}
              </div>
            ) : null}
          </div>
          {event.instructor ? (
            <div
              className="relative z-[1] text-xs leading-tight line-clamp-1 pr-1"
              style={{ opacity: usesApiColors ? 0.85 : 0.9 }}
            >
              {event.instructor}
            </div>
          ) : null}
          <div className="relative z-[1] text-xs italic leading-tight shrink-0" style={mutedStyle}>
            {formatTimeRange(event.start, event.end)}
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
