import type { TimeFilter } from "../types/state";

export const TIME_SLIDER_MIN = 5; // 5 am
export const TIME_SLIDER_MAX = 23; // 11 pm
export const TIME_SLIDER_STEP = 1;
export const TIME_SLIDER_TICK_HOURS = 3;

/** Hour marks under the slider, every 3h from min through max (includes endpoints). */
export function timeSliderTickHours(
  min = TIME_SLIDER_MIN,
  max = TIME_SLIDER_MAX,
  every = TIME_SLIDER_TICK_HOURS,
): number[] {
  const ticks: number[] = [];
  for (let hour = min; hour <= max; hour += every) {
    ticks.push(hour);
  }
  if (ticks[ticks.length - 1] !== max) ticks.push(max);
  return ticks;
}

export function formatHourLabel(hour: number): string {
  if (hour === 0) return "12 am";
  if (hour < 12) return `${hour} am`;
  if (hour === 12) return "12 pm";
  if (hour === 24) return "12 am";
  return `${hour - 12} pm`;
}

export function hourToHHMM(hour: number): string {
  const clamped = Math.min(TIME_SLIDER_MAX, Math.max(TIME_SLIDER_MIN, hour));
  return `${String(clamped).padStart(2, "0")}:00`;
}

export function parseHourValue(hhmm: string | undefined, fallback: number): number {
  if (!hhmm) return fallback;
  const hour = Number.parseInt(hhmm.split(":")[0] ?? "", 10);
  if (Number.isNaN(hour)) return fallback;
  return Math.min(TIME_SLIDER_MAX, Math.max(TIME_SLIDER_MIN, hour));
}

export function defaultTimeFilter(): TimeFilter {
  return {
    preset: "custom",
    customStart: hourToHHMM(TIME_SLIDER_MIN),
    customEnd: hourToHHMM(TIME_SLIDER_MAX),
  };
}

/** Normalize persisted / legacy preset filters into the slider range. */
export function migrateTimeFilter(raw: Partial<TimeFilter> | undefined): TimeFilter {
  if (!raw) return defaultTimeFilter();

  if (raw.preset === "morning") {
    return { preset: "custom", customStart: hourToHHMM(TIME_SLIDER_MIN), customEnd: hourToHHMM(10) };
  }
  if (raw.preset === "midday") {
    return { preset: "custom", customStart: hourToHHMM(10), customEnd: hourToHHMM(15) };
  }
  if (raw.preset === "evening") {
    return { preset: "custom", customStart: hourToHHMM(15), customEnd: hourToHHMM(TIME_SLIDER_MAX) };
  }
  if (raw.preset === "all" || (!raw.customStart && !raw.customEnd)) {
    return defaultTimeFilter();
  }

  let start = parseHourValue(raw.customStart, TIME_SLIDER_MIN);
  let end = parseHourValue(raw.customEnd, TIME_SLIDER_MAX);
  if (end <= start) end = Math.min(TIME_SLIDER_MAX, start + 1);

  return {
    preset: "custom",
    customStart: hourToHHMM(start),
    customEnd: hourToHHMM(end),
  };
}

export function timeFilterHours(timeFilter: TimeFilter): { startHour: number; endHour: number } {
  const migrated = migrateTimeFilter(timeFilter);
  return {
    startHour: parseHourValue(migrated.customStart, TIME_SLIDER_MIN),
    endHour: parseHourValue(migrated.customEnd, TIME_SLIDER_MAX),
  };
}

/** Map a 0–1 track position to a slider hour, snapped to step. */
export function hourFromTrackRatio(
  ratio: number,
  step = TIME_SLIDER_STEP,
): number {
  const span = TIME_SLIDER_MAX - TIME_SLIDER_MIN;
  const raw = TIME_SLIDER_MIN + Math.min(1, Math.max(0, ratio)) * span;
  const snapped = Math.round(raw / step) * step;
  return Math.min(TIME_SLIDER_MAX, Math.max(TIME_SLIDER_MIN, snapped));
}

/** Prefer the endpoint closer to `hour` (ties go to end). */
export function closerTimeEndpoint(
  hour: number,
  startHour: number,
  endHour: number,
): "start" | "end" {
  return Math.abs(hour - endHour) <= Math.abs(hour - startHour) ? "end" : "start";
}

/** Inclusive start/end hours on the 5am–11pm slider. Full span means no filter. */
export function eventMatchesTimeFilter(start: string, timeFilter: TimeFilter): boolean {
  const { startHour, endHour } = timeFilterHours(timeFilter);
  if (startHour <= TIME_SLIDER_MIN && endHour >= TIME_SLIDER_MAX) return true;

  const time = start.split(" ")[1] ?? "00:00:00";
  const hour = Number.parseInt(time.split(":")[0] ?? "0", 10);
  return hour >= startHour && hour <= endHour;
}
