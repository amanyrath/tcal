import { afterEach, describe, expect, it, vi } from "vitest";
import {
  eventProgressThrough,
  formatPacificClock,
  isEventHappening,
  isEventPast,
  pacificDateString,
  pacificMinutesSinceMidnight,
} from "./pacificTime";

afterEach(() => {
  vi.useRealTimers();
});

describe("pacificTime", () => {
  it("formats Pacific calendar date across UTC midnight", () => {
    // 2026-07-15 07:30 UTC = 2026-07-15 00:30 PDT
    vi.setSystemTime(new Date("2026-07-15T07:30:00.000Z"));
    expect(pacificDateString()).toBe("2026-07-15");
    expect(pacificMinutesSinceMidnight()).toBe(30);
  });

  it("uses Pacific Daylight Time in summer", () => {
    vi.setSystemTime(new Date("2026-07-15T20:00:00.000Z")); // 13:00 PDT
    expect(formatPacificClock()).toMatch(/^1:00\s?pm$/i);
    expect(pacificMinutesSinceMidnight()).toBe(13 * 60);
  });

  it("uses Pacific Standard Time in winter", () => {
    vi.setSystemTime(new Date("2026-01-15T21:00:00.000Z")); // 13:00 PST
    expect(formatPacificClock()).toMatch(/^1:00\s?pm$/i);
    expect(pacificMinutesSinceMidnight()).toBe(13 * 60);
  });

  it("marks ended events as past and upcoming as not", () => {
    vi.setSystemTime(new Date("2026-12-15T18:00:00.000Z")); // 10:00 PST
    expect(isEventPast("2026-12-15 09:30:00")).toBe(true);
    expect(isEventPast("2026-12-15 10:00:00")).toBe(true);
    expect(isEventPast("2026-12-15 10:30:00")).toBe(false);
    expect(isEventPast("2026-12-14 23:00:00")).toBe(true);
    expect(isEventPast("2026-12-16 08:00:00")).toBe(false);
  });

  it("detects in-progress events and progress through them", () => {
    vi.setSystemTime(new Date("2026-12-15T17:30:00.000Z")); // 09:30 PST
    expect(isEventHappening("2026-12-15 09:00:00", "2026-12-15 10:00:00")).toBe(true);
    expect(isEventHappening("2026-12-15 08:00:00", "2026-12-15 09:00:00")).toBe(false);
    expect(isEventHappening("2026-12-15 10:00:00", "2026-12-15 11:00:00")).toBe(false);
    expect(eventProgressThrough("2026-12-15 09:00:00", "2026-12-15 10:00:00")).toBe(0.5);
  });
});
