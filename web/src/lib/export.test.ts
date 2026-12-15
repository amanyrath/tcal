import { describe, expect, it } from "vitest";
import { inflate } from "pako";
import { createDefaultState } from "./defaults";
import { buildExportUrl, buildGymExportUrl, buildGoogleCalendarUrl, encodeFilterBundle } from "./export";
import type { EventsResponse } from "../types/events";

function decodeFilterBundle(token: string): unknown {
  const padded = token + "=".repeat((4 - (token.length % 4)) % 4);
  const binary = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(inflate(bytes)));
}

const sampleData: EventsResponse = {
  updatedAt: "2026-07-08T12:00:00Z",
  gyms: [],
  categoryGroups: [
    {
      id: "intro-classes",
      label: "Intro Classes",
      types: [{ displayName: "Intro to Climbing Class", count: 4 }],
    },
  ],
  events: [],
};

describe("encodeFilterBundle", () => {
  it("roundtrips a multi-type bundle payload", () => {
    const bundle = {
      g: ["pacific-pipe"],
      t: ["intro to climbing class", "power vinyasa"],
      p: 1 as const,
    };
    expect(decodeFilterBundle(encodeFilterBundle(bundle))).toEqual(bundle);
  });
});

describe("buildExportUrl", () => {
  it("uses plain gym params when no type filters are needed", () => {
    const state = createDefaultState({
      ...sampleData,
      categoryGroups: [],
    });
    state.activeGyms = ["pacific-pipe", "ironworks"];
    const url = buildExportUrl(state, "https://example.com");
    expect(url).toBe("https://example.com/calendar.ics?gym=pacific-pipe%2Cironworks");
    expect(url).not.toContain("type=");
    expect(url).not.toContain("f=");
  });

  it("uses a compact f token when type filters are present", () => {
    const state = createDefaultState(sampleData);
    state.activeGyms = ["pacific-pipe", "ironworks"];
    const url = buildExportUrl(state, "https://example.com");
    expect(url).toContain("f=");
    expect(url).not.toContain("type=");
    expect(url.length).toBeLessThan(300);
  });

  it("omits off and hidden groups from the compact bundle", () => {
    const state = createDefaultState(sampleData);
    state.offGroups = ["intro-classes"];
    const url = buildExportUrl(state, "https://example.com");
    expect(url).not.toContain("intro");
  });

  it("includes hidden groups in the compact bundle", () => {
    const state = createDefaultState(sampleData);
    state.hiddenGroups = ["yoga-classes"];
    const url = buildExportUrl(state, "https://example.com");
    expect(url).toContain("f=");
    const bundle = decodeFilterBundle(new URL(url).searchParams.get("f") ?? "") as {
      h?: string[];
    };
    expect(bundle.h).toEqual(["yoga-classes"]);
  });

  it("ignores the time-of-day slider", () => {
    const state = createDefaultState(sampleData);
    state.activeGyms = ["pacific-pipe"];
    const baseline = buildExportUrl(state, "https://example.com");
    state.timeFilter = { preset: "custom", customStart: "09:00", customEnd: "12:00" };
    expect(buildExportUrl(state, "https://example.com")).toBe(baseline);
    expect(baseline).not.toMatch(/09:00|12:00|time/i);
  });
});

describe("buildGymExportUrl", () => {
  it("uses a compact f token with gym and no_gym_prefix", () => {
    const state = createDefaultState(sampleData);
    const url = buildGymExportUrl("pacific-pipe", state, "https://example.com");
    expect(url).toContain("f=");
    expect(url).not.toContain("no_gym_prefix=");
    expect(url).not.toContain("type=");
  });
});

describe("buildGoogleCalendarUrl", () => {
  it("uses the /calendar/r endpoint with a webcal cid", () => {
    const google = buildGoogleCalendarUrl("https://touchstonecal.vercel.app/calendar.ics");
    expect(google).toBe(
      "https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Ftouchstonecal.vercel.app%2Fcalendar.ics",
    );
  });

  it("keeps compact f tokens short enough for Google subscribe", () => {
    const types = Array.from({ length: 70 }, (_, index) => `type ${index}`);
    const feed = `https://touchstonecal.vercel.app/calendar.ics?f=${encodeFilterBundle({
      g: ["pacific-pipe"],
      t: types,
      p: 1,
    })}`;
    const google = buildGoogleCalendarUrl(feed);
    expect(google.length).toBeLessThan(1800);
    expect(decodeURIComponent(new URL(google).searchParams.get("cid") ?? "")).toContain("f=");
  });
});
