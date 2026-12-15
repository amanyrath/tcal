import { describe, expect, it } from "vitest";
import {
  TIME_SLIDER_MAX,
  TIME_SLIDER_MIN,
  closerTimeEndpoint,
  eventMatchesTimeFilter,
  formatHourLabel,
  hourFromTrackRatio,
  migrateTimeFilter,
  presetMatchingRange,
  timeFilterFromHours,
  timeFilterFromPreset,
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

  it("keeps named presets and maps legacy midday to afternoon", () => {
    expect(migrateTimeFilter({ preset: "all" })).toEqual(timeFilterFromPreset("all"));
    expect(migrateTimeFilter({ preset: "morning" })).toEqual(timeFilterFromPreset("morning"));
    expect(migrateTimeFilter({ preset: "evening" })).toEqual(timeFilterFromPreset("evening"));
    expect(migrateTimeFilter({ preset: "midday" as "afternoon" })).toEqual(
      timeFilterFromPreset("afternoon"),
    );
  });

  it("matches slider spans back to named presets", () => {
    expect(presetMatchingRange(5, 23)).toBe("all");
    expect(presetMatchingRange(5, 10)).toBe("morning");
    expect(presetMatchingRange(10, 15)).toBe("afternoon");
    expect(presetMatchingRange(15, 23)).toBe("evening");
    expect(presetMatchingRange(9, 17)).toBe("custom");
    expect(timeFilterFromHours(5, 10).preset).toBe("morning");
    expect(timeFilterFromHours(8, 12).preset).toBe("custom");
  });

  it("treats the full 5am-11pm span as all day", () => {
    const full = timeFilterFromPreset("all");
    expect(eventMatchesTimeFilter("2026-12-15 05:00:00", full)).toBe(true);
    expect(eventMatchesTimeFilter("2026-12-15 23:00:00", full)).toBe(true);
    expect(eventMatchesTimeFilter("2026-12-15 03:00:00", full)).toBe(true);
  });

  it("filters inclusively within a narrowed slider range", () => {
    const range = timeFilterFromHours(9, 17);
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
