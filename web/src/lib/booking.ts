import { pacificDateString, pacificMinutesSinceMidnight } from "./pacificTime";

/** Yoga/fitness sessions open for booking this far before class start. */
export const BOOKING_OPENS_HOURS_BEFORE = 24;

/** Category groups that use the fixed 24h booking window. */
export const BOOKING_CATEGORY_GROUPS = new Set(["yoga-classes", "fitness-classes"]);

export type BookingPhase = "before" | "open" | "after";

export function usesStandardBookingWindow(categoryGroup: string | null | undefined): boolean {
  return Boolean(categoryGroup && BOOKING_CATEGORY_GROUPS.has(categoryGroup));
}

function parseParts(value: string): { date: string; minutes: number } {
  const [date = "", time = "00:00:00"] = value.split(" ");
  const [hours, minutes] = time.split(":").map(Number);
  return { date, minutes: hours * 60 + minutes };
}

/** Shift a Pacific wall-clock `YYYY-MM-DD HH:MM:SS` by whole hours. */
function shiftLocalDateTime(value: string, deltaHours: number): string {
  const [datePart = "", timePart = "00:00:00"] = value.split(" ");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hours, minutes, seconds] = timePart.split(":").map(Number);
  // App TZ is America/Los_Angeles (Vite + production), so local Date math matches wall time.
  const shifted = new Date(year, month - 1, day, hours, minutes, seconds || 0);
  shifted.setHours(shifted.getHours() + deltaHours);
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, "0");
  const d = String(shifted.getDate()).padStart(2, "0");
  const hh = String(shifted.getHours()).padStart(2, "0");
  const mm = String(shifted.getMinutes()).padStart(2, "0");
  const ss = String(shifted.getSeconds()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

function isAtOrAfter(
  wall: { date: string; minutes: number },
  nowDate: string,
  nowMinutes: number,
): boolean {
  if (wall.date < nowDate) return true;
  if (wall.date > nowDate) return false;
  return wall.minutes <= nowMinutes;
}

/** Class start minus 24h, as `YYYY-MM-DD HH:MM:SS`. */
export function bookingOpensAtFromStart(start: string): string {
  return shiftLocalDateTime(start, -BOOKING_OPENS_HOURS_BEFORE);
}

/**
 * Booking window phase from Pacific wall times.
 * before: now < opensAt; open: opensAt <= now < start; after: now >= start.
 */
export function bookingPhase(start: string, now: Date = new Date()): BookingPhase {
  const opensAt = bookingOpensAtFromStart(start);
  const today = pacificDateString(now);
  const nowMinutes = pacificMinutesSinceMidnight(now);
  const startParts = parseParts(start);
  const opensParts = parseParts(opensAt);

  if (isAtOrAfter(startParts, today, nowMinutes)) return "after";
  if (!isAtOrAfter(opensParts, today, nowMinutes)) return "before";
  return "open";
}
