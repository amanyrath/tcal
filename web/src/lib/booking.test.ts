import { describe, expect, it } from "vitest";
import {
  bookingOpensAtFromStart,
  bookingPhase,
  usesStandardBookingWindow,
} from "./booking";

describe("booking", () => {
  it("opens exactly 24 hours before class start", () => {
    expect(bookingOpensAtFromStart("2026-12-15 06:30:00")).toBe("2026-12-14 06:30:00");
    expect(bookingOpensAtFromStart("2026-12-15 17:00:00")).toBe("2026-12-14 17:00:00");
  });

  it("phases booking from now without needing API status", () => {
    expect(bookingPhase("2026-12-15 17:00:00", new Date(2026, 11, 14, 16, 0, 0))).toBe("before");
    expect(bookingPhase("2026-12-15 17:00:00", new Date(2026, 11, 14, 17, 0, 0))).toBe("open");
    expect(bookingPhase("2026-12-15 17:00:00", new Date(2026, 11, 15, 17, 0, 0))).toBe("after");
  });

  it("applies the 24h window only to yoga and fitness", () => {
    expect(usesStandardBookingWindow("yoga-classes")).toBe(true);
    expect(usesStandardBookingWindow("fitness-classes")).toBe(true);
    expect(usesStandardBookingWindow("gym-events")).toBe(false);
    expect(usesStandardBookingWindow("intro-to-climbing")).toBe(false);
    expect(usesStandardBookingWindow(undefined)).toBe(false);
  });
});
