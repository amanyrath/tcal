import { useState, type ReactNode } from "react";
import type { CalendarEvent } from "../types/events";
import { MAX_VISIBLE_EVENTS } from "../lib/dayOverflow";
import { formatClockTime } from "../lib/eventDisplay";
import {
  eventProgressThrough,
  formatPacificClock,
  isEventHappening,
  isEventPast,
  pacificDateString,
} from "../lib/pacificTime";
import { EventChip } from "./EventChip";
import { NowLine } from "./NowLine";

/** Fixed-width gutter for Google Day–style start-time labels in list layout. */
const LIST_TIME_RAIL_CLASS =
  "w-[3.25rem] shrink-0 text-right text-[10px] leading-tight text-gray-500 tabular-nums";

interface DayColumnProps {
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  layout: "grid" | "list";
  /** Pacific wall-clock "now"; omit to skip the now-line split. */
  now?: Date;
  /** `YYYY-MM-DD` for this column, compared in Pacific. */
  dayKey?: string;
}

function partitionDayEvents(
  events: CalendarEvent[],
  now: Date | undefined,
  dayKey: string | undefined,
): {
  pastEvents: CalendarEvent[];
  currentEvents: CalendarEvent[];
  upcomingEvents: CalendarEvent[];
  isPacificToday: boolean;
} {
  const pacificToday = now ? pacificDateString(now) : null;
  const isPacificToday = Boolean(now && dayKey && dayKey === pacificToday);

  // Now-line / minimize only applies to Pacific today. Other days keep full cards.
  if (!isPacificToday || !now) {
    return {
      pastEvents: [],
      currentEvents: [],
      upcomingEvents: events,
      isPacificToday: false,
    };
  }

  const pastEvents: CalendarEvent[] = [];
  const currentEvents: CalendarEvent[] = [];
  const upcomingEvents: CalendarEvent[] = [];

  for (const event of events) {
    if (isEventPast(event.end, now)) {
      pastEvents.push(event);
    } else if (isEventHappening(event.start, event.end, now)) {
      currentEvents.push(event);
    } else {
      upcomingEvents.push(event);
    }
  }

  return { pastEvents, currentEvents, upcomingEvents, isPacificToday: true };
}

export function DayColumn({
  events,
  onEventClick,
  layout,
  now,
  dayKey,
}: DayColumnProps) {
  const [expanded, setExpanded] = useState(false);

  if (events.length === 0) {
    return (
      <p className={`text-gray-400 text-center ${layout === "grid" ? "text-xs py-4" : "text-sm"}`}>
        No events
      </p>
    );
  }

  const { pastEvents, currentEvents, upcomingEvents, isPacificToday } = partitionDayEvents(
    events,
    now,
    dayKey,
  );

  const nowLabel = now ? formatPacificClock(now) : "";
  const hasCurrent = currentEvents.length > 0;
  const showStandaloneNowLine =
    isPacificToday && !hasCurrent && (pastEvents.length > 0 || upcomingEvents.length > 0);

  const fullUpcoming = [...currentEvents, ...upcomingEvents];
  const hasOverflow = upcomingEvents.length + currentEvents.length > MAX_VISIBLE_EVENTS;
  const visibleUpcoming = expanded
    ? upcomingEvents
    : upcomingEvents.slice(0, Math.max(0, MAX_VISIBLE_EVENTS - currentEvents.length));
  const remaining = fullUpcoming.length - currentEvents.length - visibleUpcoming.length;

  const overflowButton = hasOverflow && remaining > 0 ? (
    <button
      type="button"
      onClick={() => setExpanded((value) => !value)}
      aria-expanded={expanded}
      className="w-full text-left text-xs font-medium text-gray-600 hover:text-gray-800 py-1 px-1"
    >
      {expanded ? "Show less" : `+${remaining} more`}
    </button>
  ) : null;

  const renderChip = (event: CalendarEvent, past = false) => {
    const overlay =
      !past && now && isEventHappening(event.start, event.end, now)
        ? {
            label: nowLabel,
            progress: eventProgressThrough(event.start, event.end, now),
          }
        : undefined;

    return (
      <EventChip
        key={event.id}
        event={event}
        onClick={() => onEventClick(event)}
        fullWidth
        uniformHeight={layout === "list"}
        past={past}
        nowOverlay={overlay}
      />
    );
  };

  const renderListRow = (event: CalendarEvent, past = false) => (
    <li key={event.id} className="flex items-start gap-2">
      <span
        className={`${LIST_TIME_RAIL_CLASS} ${past ? "pt-0.5" : "pt-1.5"}`}
        aria-hidden="true"
      >
        {formatClockTime(event.start)}
      </span>
      <div className="min-w-0 flex-1">{renderChip(event, past)}</div>
    </li>
  );

  const listRailPad = (child: ReactNode) => (
    <div className="flex items-center gap-2">
      <span className={`${LIST_TIME_RAIL_CLASS} invisible`} aria-hidden="true">
        12:00pm
      </span>
      <div className="min-w-0 flex-1">{child}</div>
    </div>
  );

  if (layout === "list") {
    return (
      <>
        <ul className="space-y-1">
          {pastEvents.map((event) => renderListRow(event, true))}
        </ul>
        {showStandaloneNowLine ? listRailPad(<NowLine label={nowLabel} />) : null}
        <ul className="space-y-1">
          {currentEvents.map((event) => renderListRow(event))}
          {visibleUpcoming.map((event) => renderListRow(event))}
        </ul>
        {overflowButton ? listRailPad(overflowButton) : null}
      </>
    );
  }

  return (
    <div className="space-y-1 px-0.5">
      {pastEvents.map((event) => renderChip(event, true))}
      {showStandaloneNowLine ? <NowLine label={nowLabel} /> : null}
      {currentEvents.map((event) => renderChip(event))}
      {visibleUpcoming.map((event) => renderChip(event))}
      {overflowButton}
    </div>
  );
}
