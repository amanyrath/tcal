import { describe, expect, it } from "vitest";
import {
  HOUR_EVENT_HEIGHT,
  MIN_EVENT_HEIGHT,
  MOBILE_LIST_CHIP_HEIGHT,
  PIXELS_PER_MINUTE,
  eventDurationMinutes,
  eventHeightFromDuration,
} from "./eventTime";

describe("eventDurationMinutes", () => {
  it("returns duration between start and end", () => {
    expect(
      eventDurationMinutes("2026-07-08 18:00:00", "2026-07-08 19:00:00"),
    ).toBe(60);
    expect(
      eventDurationMinutes("2026-07-08 06:15:00", "2026-07-08 07:15:00"),
    ).toBe(60);
  });
});

describe("eventHeightFromDuration", () => {
  it("scales height with class duration", () => {
    const short = eventHeightFromDuration("2026-07-08 12:00:00", "2026-07-08 12:30:00");
    const long = eventHeightFromDuration("2026-07-08 12:00:00", "2026-07-08 14:00:00");
    expect(short).toBeLessThan(long);
    expect(long).toBe(120 * 1.2);
  });

  it("enforces a minimum height for short classes", () => {
    expect(
      eventHeightFromDuration("2026-07-08 12:00:00", "2026-07-08 12:05:00"),
    ).toBe(40);
  });

  it("matches HOUR_EVENT_HEIGHT for a 60-minute class", () => {
    expect(HOUR_EVENT_HEIGHT).toBe(60 * PIXELS_PER_MINUTE);
    expect(
      eventHeightFromDuration("2026-07-08 12:00:00", "2026-07-08 13:00:00"),
    ).toBe(HOUR_EVENT_HEIGHT);
  });
});

describe("MOBILE_LIST_CHIP_HEIGHT", () => {
  it("is modestly under the full 1hr pixel height", () => {
    expect(MOBILE_LIST_CHIP_HEIGHT).toBeLessThan(HOUR_EVENT_HEIGHT);
    expect(MOBILE_LIST_CHIP_HEIGHT).toBeGreaterThanOrEqual(MIN_EVENT_HEIGHT);
  });
});
