import { useState } from "react";
import type { CalendarEvent } from "../types/events";
import { MAX_VISIBLE_EVENTS } from "../lib/dayOverflow";
import {
  eventProgressThrough,
  formatPacificClock,
  isEventHappening,
  isEventPast,
  pacificDateString,
} from "../lib/pacificTime";
import { EventChip } from "./EventChip";
import { NowLine } from "./NowLine";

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
  if (!now || !dayKey) {
    return {
      pastEvents: [],
      currentEvents: [],
      upcomingEvents: events,
      isPacificToday: false,
    };
  }

  const pacificToday = pacificDateString(now);
  const isPacificToday = dayKey === pacificToday;
  const isPacificPastDay = dayKey < pacificToday;

  if (isPacificPastDay) {
    return {
      pastEvents: events,
      currentEvents: [],
      upcomingEvents: [],
      isPacificToday: false,
    };
  }

  if (!isPacificToday) {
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

  return { pastEvents, currentEvents, upcomingEvents, isPacificToday };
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
  // Standalone line only when nothing is in progress (gap between past and upcoming).
  const showStandaloneNowLine =
    isPacificToday && !hasCurrent && (pastEvents.length > 0 || upcomingEvents.length > 0);

  const fullUpcoming = [...currentEvents, ...upcomingEvents];
  const hasOverflow = upcomingEvents.length + currentEvents.length > MAX_VISIBLE_EVENTS;
  // Keep current events visible; overflow only trims later upcoming cards.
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
        past={past}
        nowOverlay={overlay}
      />
    );
  };

  if (layout === "list") {
    return (
      <>
        <ul className="space-y-1">
          {pastEvents.map((event) => (
            <li key={event.id}>{renderChip(event, true)}</li>
          ))}
        </ul>
        {showStandaloneNowLine ? <NowLine label={nowLabel} /> : null}
        <ul className="space-y-1">
          {currentEvents.map((event) => (
            <li key={event.id}>{renderChip(event)}</li>
          ))}
          {visibleUpcoming.map((event) => (
            <li key={event.id}>{renderChip(event)}</li>
          ))}
        </ul>
        {overflowButton}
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
