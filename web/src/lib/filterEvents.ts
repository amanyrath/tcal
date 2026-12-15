import type { CalendarEvent } from "../types/events";
import type { AppState } from "../types/state";
import { normalizeGroupId } from "./groupIds";
import { isEventPast, pacificDateString } from "./pacificTime";
import { eventMatchesTimeFilter } from "./timeFilter";

function isFull(capacity: string | null): boolean {
  if (!capacity) return false;
  const lower = capacity.toLowerCase();
  return lower.includes("full") || lower.includes("waitlist");
}

/**
 * Time-of-day slider only narrows *today* (Pacific).
 * Earlier today stays in the list so DayColumn can gray/minimize it;
 * other calendar days ignore the slider entirely.
 */
export function filterEvents(
  events: CalendarEvent[],
  state: AppState,
  now: Date = new Date(),
): CalendarEvent[] {
  const activeGyms = new Set(state.activeGyms);
  const hiddenGroups = new Set(state.hiddenGroups);
  const offGroups = new Set(state.offGroups);
  const pacificToday = pacificDateString(now);

  return events.filter((event) => {
    if (!activeGyms.has(event.gymKey)) return false;
    if (state.hideFull && isFull(event.capacity)) return false;

    const groupId = normalizeGroupId(event.categoryGroup);
    if (hiddenGroups.has(groupId)) return false;
    if (offGroups.has(groupId)) return false;

    const enabled = state.enabledTypes[groupId];
    if (enabled !== undefined) {
      if (enabled.length === 0) return false;
      if (!enabled.includes(event.displayName)) return false;
    }

    const eventDay = event.start.slice(0, 10);
    if (eventDay === pacificToday) {
      // Keep ended classes visible (gray/minimized in the UI).
      if (isEventPast(event.end, now)) return true;
      if (!eventMatchesTimeFilter(event.start, state.timeFilter)) return false;
    }

    return true;
  });
}
