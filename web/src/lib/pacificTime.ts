/** Calendar wall times and "now" are always America/Los_Angeles (handles DST). */
export const PACIFIC_TIME_ZONE = "America/Los_Angeles";

const pacificDateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const pacificClockParts = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function part(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string {
  return parts.find((entry) => entry.type === type)?.value ?? "";
}

/** Local calendar date in Pacific, `YYYY-MM-DD`. */
export function pacificDateString(date = new Date()): string {
  const parts = pacificDateParts.formatToParts(date);
  return `${part(parts, "year")}-${part(parts, "month")}-${part(parts, "day")}`;
}

/** Minutes from Pacific midnight for `date`. */
export function pacificMinutesSinceMidnight(date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(part(parts, "hour") === "24" ? "0" : part(parts, "hour"));
  const minute = Number(part(parts, "minute"));
  return hour * 60 + minute;
}

/** Format like `9:16 am` in Pacific. */
export function formatPacificClock(date = new Date()): string {
  return pacificClockParts.format(date).toLowerCase().replace(/\u202f/g, " ");
}

function eventDateAndMinutes(value: string): { date: string; minutes: number } {
  const [date, time = "00:00:00"] = value.split(" ");
  const [hours, minutes] = time.split(":").map(Number);
  return { date, minutes: hours * 60 + minutes };
}

/**
 * Event timestamps are Pacific wall times: `YYYY-MM-DD HH:MM:SS`.
 * An event has already happened once its end is at or before current Pacific time.
 */
export function isEventPast(
  end: string,
  now: Date = new Date(),
): boolean {
  const today = pacificDateString(now);
  const { date: endDate, minutes: endMinutes } = eventDateAndMinutes(end);
  if (endDate < today) return true;
  if (endDate > today) return false;
  return endMinutes <= pacificMinutesSinceMidnight(now);
}

/** True while Pacific now is within [start, end). */
export function isEventHappening(
  start: string,
  end: string,
  now: Date = new Date(),
): boolean {
  const today = pacificDateString(now);
  const { date: startDate, minutes: startMinutes } = eventDateAndMinutes(start);
  const { date: endDate, minutes: endMinutes } = eventDateAndMinutes(end);
  if (startDate > today || endDate < today) return false;
  if (startDate < today && endDate > today) return true;
  const nowMinutes = pacificMinutesSinceMidnight(now);
  if (startDate < today) return nowMinutes < endMinutes;
  if (endDate > today) return nowMinutes >= startMinutes;
  return nowMinutes >= startMinutes && nowMinutes < endMinutes;
}

/**
 * How far through an in-progress event we are, 0..1.
 * Used to draw the now-line across the card.
 */
export function eventProgressThrough(
  start: string,
  end: string,
  now: Date = new Date(),
): number {
  const { minutes: startMinutes } = eventDateAndMinutes(start);
  const { minutes: endMinutes } = eventDateAndMinutes(end);
  const duration = Math.max(endMinutes - startMinutes, 1);
  const elapsed = pacificMinutesSinceMidnight(now) - startMinutes;
  return Math.min(1, Math.max(0, elapsed / duration));
}
