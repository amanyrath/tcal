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
  return syncEnabledTypesWithCatalog(current, catalog, DEFAULT_HIDDEN_GROUPS, []);
}

/**
 * Keep the user's category checkbox choices when the gym-scoped catalog
 * changes. Groups missing from the catalog (gym temporarily off) stay in
 * state so re-adding that gym restores the same selection.
 *
 * Auto-enable all types only for groups the user has never configured.
 * Once a group has an explicit list (even empty), only prune stale names.
 */
export function syncEnabledTypesWithCatalog(
  current: Record<string, string[]>,
  catalog: CategoryGroup[],
  hiddenGroups: string[],
  offGroups: string[],
): Record<string, string[]> {
  const hidden = new Set([...DEFAULT_HIDDEN_GROUPS, ...hiddenGroups]);
  const off = new Set(offGroups);
  const next: Record<string, string[]> = { ...current };

  for (const group of catalog) {
    const catalogNames = group.types.map((type) => type.displayName);
    if (catalogNames.length === 0) continue;

    const visibleNames = new Set(catalogNames);
    const configured = Object.prototype.hasOwnProperty.call(current, group.id);
    const existing = configured ? (current[group.id] ?? []) : [];
    const pruned = existing.filter((name) => visibleNames.has(name));
    const skipAutoEnable = hidden.has(group.id) || off.has(group.id);

    if (skipAutoEnable) {
      next[group.id] = pruned;
      continue;
    }

    if (!configured) {
      next[group.id] = catalogNames;
      continue;
    }

    next[group.id] = pruned;
  }

  return next;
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
