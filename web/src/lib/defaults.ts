import type { CategoryGroup, EventsResponse } from "../types/events";
import type { AppState } from "../types/state";
import { startOfWeek } from "./dates";
import { HOME_GYM, DEFAULT_GYM_ORDER } from "./gyms";
import { defaultTimeFilter } from "./timeFilter";

export const DEFAULT_HIDDEN_GROUPS: string[] = [];

export function buildEnabledTypes(catalog: CategoryGroup[]): Record<string, string[]> {
  const hidden = new Set(DEFAULT_HIDDEN_GROUPS);
  const enabledTypes: Record<string, string[]> = {};

  for (const group of catalog) {
    if (hidden.has(group.id) || group.types.length === 0) continue;
    enabledTypes[group.id] = group.types.map((type) => type.displayName);
  }

  return enabledTypes;
}

/** Default class-category + hidden filter state for the current gym-scoped catalog. */
export function categoryFilterDefaults(
  catalog: CategoryGroup[],
): Pick<AppState, "enabledTypes" | "hiddenGroups" | "offGroups"> {
  return {
    enabledTypes: buildEnabledTypes(catalog),
    hiddenGroups: [...DEFAULT_HIDDEN_GROUPS],
    offGroups: [],
  };
}

/** Reset targets for the Filters panel: categories, hidden, and time of day (not gyms / hide-full). */
export function filterDefaults(
  catalog: CategoryGroup[],
): Pick<AppState, "enabledTypes" | "hiddenGroups" | "offGroups" | "timeFilter"> {
  return {
    ...categoryFilterDefaults(catalog),
    timeFilter: defaultTimeFilter(),
  };
}

export function syncEnabledTypes(
  current: Record<string, string[]>,
  catalog: CategoryGroup[],
): Record<string, string[]> {
  return syncEnabledTypesWithCatalog(current, catalog, DEFAULT_HIDDEN_GROUPS, []).enabledTypes;
}

export interface SyncEnabledTypesResult {
  enabledTypes: Record<string, string[]>;
  /** Display names the user left unchecked; survives gym toggles that drop them from the catalog. */
  suppressedTypes: Record<string, string[]>;
}

/**
 * Keep the user's category checkbox choices when the gym-scoped catalog
 * changes. Groups missing from the catalog (gym temporarily off) stay in
 * state so re-adding that gym restores the same selection.
 *
 * Types that leave the catalog are not pruned from enabledTypes (so remaining
 * gyms keep their events, and re-adding a gym restores its types). Brand-new
 * catalog types are auto-enabled for on groups unless the user previously
 * unchecked them (tracked via suppressedTypes + previousCatalog).
 */
export function syncEnabledTypesWithCatalog(
  current: Record<string, string[]>,
  catalog: CategoryGroup[],
  hiddenGroups: string[],
  offGroups: string[],
  previousCatalog: CategoryGroup[] | null = null,
  suppressedTypes: Record<string, string[]> = {},
): SyncEnabledTypesResult {
  const hidden = new Set([...DEFAULT_HIDDEN_GROUPS, ...hiddenGroups]);
  const off = new Set(offGroups);
  const next: Record<string, string[]> = { ...current };
  const suppressed: Record<string, Set<string>> = {};

  for (const [groupId, names] of Object.entries(suppressedTypes)) {
    suppressed[groupId] = new Set(names);
  }

  const previousByGroup = new Map<string, Set<string>>();
  if (previousCatalog) {
    for (const group of previousCatalog) {
      previousByGroup.set(group.id, new Set(group.types.map((type) => type.displayName)));
    }
  }

  for (const group of catalog) {
    const catalogNames = group.types.map((type) => type.displayName);
    if (catalogNames.length === 0) continue;

    const configured = Object.prototype.hasOwnProperty.call(current, group.id);
    const existing = configured ? (current[group.id] ?? []) : [];
    const existingSet = new Set(existing);
    const skipAutoEnable = hidden.has(group.id) || off.has(group.id);
    const groupSuppressed = suppressed[group.id] ?? new Set<string>();

    let hadAllPrevious = false;
    if (configured && previousCatalog && previousByGroup.has(group.id)) {
      const prevNames = previousByGroup.get(group.id)!;
      hadAllPrevious = [...prevNames].every((name) => existingSet.has(name));
      for (const name of prevNames) {
        if (!existingSet.has(name)) groupSuppressed.add(name);
      }
      for (const name of existing) {
        groupSuppressed.delete(name);
      }
      if (groupSuppressed.size > 0) suppressed[group.id] = groupSuppressed;
      else delete suppressed[group.id];
    }

    if (skipAutoEnable) {
      next[group.id] = existing;
      continue;
    }

    if (!configured) {
      next[group.id] = catalogNames;
      continue;
    }

    // Never prune types that left the catalog — keep them for restore / other gyms.
    const merged = [...existing];
    const known = new Set(existing);

    // Auto-add newly appeared catalog types only when the prior selection was
    // complete (all previously visible types enabled), and skip unchecked names.
    if (previousCatalog && hadAllPrevious) {
      for (const name of catalogNames) {
        if (known.has(name)) continue;
        if (groupSuppressed.has(name)) continue;
        merged.push(name);
        known.add(name);
      }
    }

    next[group.id] = merged;
  }

  const nextSuppressed: Record<string, string[]> = {};
  for (const [groupId, names] of Object.entries(suppressed)) {
    if (names.size > 0) nextSuppressed[groupId] = Array.from(names);
  }

  return { enabledTypes: next, suppressedTypes: nextSuppressed };
}

export function createDefaultState(data?: EventsResponse, catalog?: CategoryGroup[]): AppState {
  const resolvedCatalog = catalog ?? data?.categoryGroups ?? [];
  return {
    homeGym: HOME_GYM,
    activeGyms: [HOME_GYM],
    gymOrder: [...DEFAULT_GYM_ORDER],
    enabledTypes: resolvedCatalog.length > 0 ? buildEnabledTypes(resolvedCatalog) : {},
    hiddenGroups: [...DEFAULT_HIDDEN_GROUPS],
    offGroups: [],
    hideFull: false,
    timeFilter: defaultTimeFilter(),
    collapsedSections: {
      gyms: false,
      time: false,
      categories: false,
      hidden: true,
    },
    filterPanelOpen: true,
    view: "week",
    weekStart: startOfWeek(),
  };
}
