import { describe, expect, it } from "vitest";
import {
  categoryFilterDefaults,
  createDefaultState,
  filterDefaults,
  syncEnabledTypesWithCatalog,
} from "./defaults";
import type { EventsResponse } from "../types/events";
import { defaultTimeFilter } from "./timeFilter";

const sampleData: EventsResponse = {
  updatedAt: "2026-07-08T12:00:00Z",
  gyms: [],
  categoryGroups: [
    {
      id: "yoga-classes",
      label: "Yoga Classes",
      types: [
        { displayName: "Yoga for Climbers", count: 5 },
        { displayName: "Vinyasa", count: 3 },
      ],
    },
    {
      id: "fitness-classes",
      label: "Fitness Classes",
      types: [{ displayName: "HIIT Mixtapes", count: 2 }],
    },
    {
      id: "gym-events",
      label: "Gym Events",
      types: [{ displayName: "Speed Wall Hours", count: 1 }],
    },
  ],
  events: [],
};

describe("createDefaultState", () => {
  it("selects all class types in visible categories", () => {
    const state = createDefaultState(sampleData);
    expect(state.enabledTypes["yoga-classes"]).toEqual(["Yoga for Climbers", "Vinyasa"]);
    expect(state.enabledTypes["fitness-classes"]).toEqual(["HIIT Mixtapes"]);
    expect(state.enabledTypes["gym-events"]).toEqual(["Speed Wall Hours"]);
    expect(state.offGroups).toEqual([]);
  });

  it("starts with the home gym selected", () => {
    const state = createDefaultState(sampleData);
    expect(state.activeGyms).toEqual(["pacific-pipe"]);
  });
});

describe("categoryFilterDefaults", () => {
  it("enables all catalog types and clears off/hidden groups", () => {
    const defaults = categoryFilterDefaults(sampleData.categoryGroups);
    expect(defaults.enabledTypes).toEqual({
      "yoga-classes": ["Yoga for Climbers", "Vinyasa"],
      "fitness-classes": ["HIIT Mixtapes"],
      "gym-events": ["Speed Wall Hours"],
    });
    expect(defaults.hiddenGroups).toEqual([]);
    expect(defaults.offGroups).toEqual([]);
  });

  it("does not touch unrelated app state fields when spread", () => {
    const base = createDefaultState(sampleData);
    const dirty = {
      ...base,
      hideFull: true,
      timeFilter: { ...defaultTimeFilter(), customStart: "08:00", customEnd: "12:00" },
      activeGyms: ["mission-cliffs", "dogpatch"],
      enabledTypes: { "yoga-classes": ["Vinyasa"] },
      hiddenGroups: ["gym-events"],
      offGroups: ["fitness-classes"],
    };
    const next = {
      ...dirty,
      ...categoryFilterDefaults(sampleData.categoryGroups),
    };

    expect(next.hideFull).toBe(true);
    expect(next.timeFilter.customStart).toBe("08:00");
    expect(next.activeGyms).toEqual(["mission-cliffs", "dogpatch"]);
    expect(next.offGroups).toEqual([]);
    expect(next.hiddenGroups).toEqual([]);
    expect(next.enabledTypes["yoga-classes"]).toEqual(["Yoga for Climbers", "Vinyasa"]);
  });
});

describe("filterDefaults", () => {
  it("resets categories, hidden, and time of day but not gyms or hide-full", () => {
    const base = createDefaultState(sampleData);
    const dirty = {
      ...base,
      hideFull: true,
      timeFilter: { ...defaultTimeFilter(), customStart: "08:00", customEnd: "12:00" },
      activeGyms: ["mission-cliffs", "dogpatch"],
      homeGym: "mission-cliffs",
      gymOrder: ["dogpatch", "mission-cliffs", "pacific-pipe"],
      enabledTypes: { "yoga-classes": ["Vinyasa"] },
      hiddenGroups: ["gym-events"],
      offGroups: ["fitness-classes"],
    };
    const next = {
      ...dirty,
      ...filterDefaults(sampleData.categoryGroups),
    };

    expect(next.hideFull).toBe(true);
    expect(next.timeFilter).toEqual(defaultTimeFilter());
    expect(next.activeGyms).toEqual(["mission-cliffs", "dogpatch"]);
    expect(next.homeGym).toBe("mission-cliffs");
    expect(next.gymOrder).toEqual(["dogpatch", "mission-cliffs", "pacific-pipe"]);
    expect(next.offGroups).toEqual([]);
    expect(next.hiddenGroups).toEqual([]);
    expect(next.enabledTypes["yoga-classes"]).toEqual(["Yoga for Climbers", "Vinyasa"]);
  });
});

describe("syncEnabledTypesWithCatalog", () => {
  const catalog = sampleData.categoryGroups;

  it("preserves an explicit partial selection when the catalog gains types", () => {
    const next = syncEnabledTypesWithCatalog({ "yoga-classes": ["Vinyasa"] }, catalog, [], []);
    expect(next["yoga-classes"]).toEqual(["Vinyasa"]);
  });

  it("auto-enables all types only for groups the user has never configured", () => {
    const next = syncEnabledTypesWithCatalog({}, catalog, [], []);
    expect(next["yoga-classes"]).toEqual(["Yoga for Climbers", "Vinyasa"]);
    expect(next["fitness-classes"]).toEqual(["HIIT Mixtapes"]);
  });

  it("keeps an explicit empty selection instead of re-enabling everything", () => {
    const next = syncEnabledTypesWithCatalog({ "yoga-classes": [] }, catalog, [], []);
    expect(next["yoga-classes"]).toEqual([]);
  });

  it("prunes types that are no longer in the catalog but keeps other groups", () => {
    const next = syncEnabledTypesWithCatalog(
      { "yoga-classes": ["Vinyasa", "Yoga for Climbers"], "fitness-classes": ["HIIT Mixtapes"] },
      [{ id: "yoga-classes", label: "Yoga Classes", types: [{ displayName: "Vinyasa", count: 1 }] }],
      [],
      [],
    );
    expect(next["yoga-classes"]).toEqual(["Vinyasa"]);
    expect(next["fitness-classes"]).toEqual(["HIIT Mixtapes"]);
  });

  it("restores preserved selections when a group returns to the catalog", () => {
    const afterGymRemoved = syncEnabledTypesWithCatalog(
      { "yoga-classes": ["Vinyasa"], "fitness-classes": ["HIIT Mixtapes"] },
      [{ id: "fitness-classes", label: "Fitness Classes", types: [{ displayName: "HIIT Mixtapes", count: 2 }] }],
      [],
      [],
    );
    expect(afterGymRemoved["yoga-classes"]).toEqual(["Vinyasa"]);

    const afterGymReadded = syncEnabledTypesWithCatalog(afterGymRemoved, catalog, [], []);
    expect(afterGymReadded["yoga-classes"]).toEqual(["Vinyasa"]);
    expect(afterGymReadded["fitness-classes"]).toEqual(["HIIT Mixtapes"]);
  });

  it("does not auto-enable types for off groups", () => {
    const next = syncEnabledTypesWithCatalog({ "yoga-classes": ["Vinyasa"] }, catalog, [], ["yoga-classes"]);
    expect(next["yoga-classes"]).toEqual(["Vinyasa"]);
  });

  it("does not auto-enable types for hidden groups", () => {
    const next = syncEnabledTypesWithCatalog({ "yoga-classes": ["Vinyasa"] }, catalog, ["yoga-classes"], []);
    expect(next["yoga-classes"]).toEqual(["Vinyasa"]);
  });
});
