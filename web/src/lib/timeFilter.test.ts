import { describe, expect, it } from "vitest";
import {
  TIME_SLIDER_MAX,
  TIME_SLIDER_MIN,
  closerTimeEndpoint,
  eventMatchesTimeFilter,
  formatHourLabel,
  hourFromTrackRatio,
  migrateTimeFilter,
  timeSliderTickHours,
} from "./timeFilter";

describe("timeFilter", () => {
  it("formats hour labels", () => {
    expect(formatHourLabel(5)).toBe("5 am");
    expect(formatHourLabel(12)).toBe("12 pm");
    expect(formatHourLabel(23)).toBe("11 pm");
  });

  it("lists tick hours every 3 hours including endpoints", () => {
    expect(timeSliderTickHours()).toEqual([5, 8, 11, 14, 17, 20, 23]);
  });

  it("migrates legacy presets into the slider range", () => {
    expect(migrateTimeFilter({ preset: "all", customStart: "06:00", customEnd: "21:00" })).toEqual({
      preset: "custom",
      customStart: "05:00",
      customEnd: "23:00",
    });
    expect(migrateTimeFilter({ preset: "morning", customStart: "06:00", customEnd: "21:00" })).toEqual({
      preset: "custom",
      customStart: "05:00",
      customEnd: "10:00",
    });
    expect(migrateTimeFilter({ preset: "evening", customStart: "06:00", customEnd: "21:00" })).toEqual({
      preset: "custom",
      customStart: "15:00",
      customEnd: "23:00",
    });
  });

  it("treats the full 5am-11pm span as all day", () => {
    const full = {
      preset: "custom" as const,
      customStart: `${String(TIME_SLIDER_MIN).padStart(2, "0")}:00`,
      customEnd: `${String(TIME_SLIDER_MAX).padStart(2, "0")}:00`,
    };
    expect(eventMatchesTimeFilter("2026-12-15 05:00:00", full)).toBe(true);
    expect(eventMatchesTimeFilter("2026-12-15 23:00:00", full)).toBe(true);
    expect(eventMatchesTimeFilter("2026-12-15 03:00:00", full)).toBe(true);
  });

  it("filters inclusively within a narrowed slider range", () => {
    const range = {
      preset: "custom" as const,
      customStart: "09:00",
      customEnd: "17:00",
    };
    expect(eventMatchesTimeFilter("2026-12-15 08:00:00", range)).toBe(false);
    expect(eventMatchesTimeFilter("2026-12-15 09:00:00", range)).toBe(true);
    expect(eventMatchesTimeFilter("2026-12-15 17:00:00", range)).toBe(true);
    expect(eventMatchesTimeFilter("2026-12-15 18:00:00", range)).toBe(false);
  });

  it("snaps track clicks to the nearest hour step", () => {
    expect(hourFromTrackRatio(0)).toBe(TIME_SLIDER_MIN);
    expect(hourFromTrackRatio(1)).toBe(TIME_SLIDER_MAX);
    // Midway between 5am and 11pm is ~2pm; nearest hour.
    expect(hourFromTrackRatio(0.5)).toBe(14);
    expect(hourFromTrackRatio(0.5 + 0.01)).toBe(14);
  });

  it("picks the closer start/end endpoint (ties prefer end)", () => {
    expect(closerTimeEndpoint(7, 5, 23)).toBe("start");
    expect(closerTimeEndpoint(20, 5, 23)).toBe("end");
    expect(closerTimeEndpoint(14, 5, 23)).toBe("end");
    expect(closerTimeEndpoint(10, 9, 17)).toBe("start");
    expect(closerTimeEndpoint(16, 9, 17)).toBe("end");
    expect(closerTimeEndpoint(13, 9, 17)).toBe("end");
  });
});
