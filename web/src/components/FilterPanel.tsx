import { useEffect, useRef, useState } from "react";
import type { CategoryGroup } from "../types/events";
import type { AppState, TimeFilter, TimeFilterPreset } from "../types/state";
import { mergeSubgroups, hasSubgroupStructure } from "../lib/categories";
import { VISIBLE_GROUP_IDS } from "../lib/groupIds";
import { gymsGroupedByRegion } from "../lib/gyms";
import {
  TIME_PRESET_OPTIONS,
  TIME_SLIDER_MAX,
  TIME_SLIDER_MIN,
  closerTimeEndpoint,
  formatHourLabel,
  hourFromTrackRatio,
  timeFilterFromHours,
  timeFilterFromPreset,
  timeFilterHours,
  timeSliderTickHours,
} from "../lib/timeFilter";

interface FilterPanelProps {
  state: AppState;
  categoryGroups: CategoryGroup[];
  allowedGymKeys?: string[];
  onToggleGym: (gymKey: string) => void;
  onSetGroupTypes: (groupId: string, displayNames: string[]) => void;
  onHideGroup: (groupId: string) => void;
  onUnhideGroup: (groupId: string) => void;
  onToggleType: (groupId: string, displayName: string, enabled: boolean) => void;
  onToggleSection: (section: keyof AppState["collapsedSections"]) => void;
  onSetTimeFilter: (patch: Partial<TimeFilter>) => void;
  onToggleHideFull: () => void;
  onResetFilters: () => void;
  onClose?: () => void;
}

export function FilterPanel({
  state,
  categoryGroups,
  allowedGymKeys,
  onToggleGym,
  onSetGroupTypes,
  onHideGroup,
  onUnhideGroup,
  onToggleType,
  onToggleSection,
  onSetTimeFilter,
  onToggleHideFull,
  onResetFilters,
  onClose,
}: FilterPanelProps) {
  const activeGyms = new Set(state.activeGyms);
  const allowed = allowedGymKeys ? new Set(allowedGymKeys) : null;
  const gymRegions = gymsGroupedByRegion(state.gymOrder)
    .map(({ region, gyms }) => ({
      region,
      gyms: allowed ? gyms.filter((gym) => allowed.has(gym.key)) : gyms,
    }))
    .filter(({ gyms }) => gyms.length > 0);
  const hiddenSet = new Set(state.hiddenGroups);
  const offSet = new Set(state.offGroups);

  const visibleGroups = categoryGroups.filter(
    (group) =>
      VISIBLE_GROUP_IDS.has(group.id) &&
      !hiddenSet.has(group.id) &&
      group.types.length > 0,
  );
  const hiddenGroups = categoryGroups.filter(
    (group) => hiddenSet.has(group.id) && group.types.length > 0,
  );

  return (
    <aside className="flex flex-col h-full bg-white border-r border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-gray-100 min-h-11">
        <h2 className="text-sm font-semibold text-gray-800">Filters</h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="md:hidden -mr-1 px-2 py-1.5 text-gray-500 text-sm min-h-9 min-w-9"
          >
            Close
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto text-sm">
        <div className="border-b border-gray-100 px-3 py-2">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={state.hideFull}
              onChange={onToggleHideFull}
            />
            <span className="font-medium text-gray-700">Hide full classes</span>
          </label>
        </div>

        <Section
          title="Gyms"
          collapsed={state.collapsedSections.gyms}
          onToggle={() => onToggleSection("gyms")}
        >
          <div className="space-y-3">
            {gymRegions.map(({ region, gyms }) => (
              <div key={region.id}>
                <div className="text-xs font-medium text-gray-500 px-1 py-0.5">{region.label}</div>
                <ul className="space-y-1">
                  {gyms.map((gym) => (
                    <li key={gym.key}>
                      <label className="flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-gray-50 rounded">
                        <input
                          type="checkbox"
                          checked={activeGyms.has(gym.key)}
                          onChange={() => onToggleGym(gym.key)}
                        />
                        <span className="flex-1 truncate">{gym.shortName}</span>
                        {gym.key === state.homeGym && (
                          <span className="text-[10px] uppercase tracking-wide text-gray-400">Home</span>
                        )}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Time of Day"
          collapsed={state.collapsedSections.time}
          onToggle={() => onToggleSection("time")}
        >
          <TimeFilterSection
            timeFilter={state.timeFilter}
            onSetTimeFilter={onSetTimeFilter}
          />
        </Section>

        <Section
          title="Class Categories"
          collapsed={state.collapsedSections.categories}
          onToggle={() => onToggleSection("categories")}
        >
          <div className="space-y-3">
            {visibleGroups.length === 0 ? (
              <p className="text-gray-400 px-1">No categories available</p>
            ) : (
              visibleGroups.map((group) => {
              const isOn = !offSet.has(group.id);
              return (
                <CategoryGroupSection
                  key={group.id}
                  group={group}
                  isOn={isOn}
                  enabledTypes={new Set(state.enabledTypes[group.id] ?? [])}
                  onSetGroupTypes={(names) => onSetGroupTypes(group.id, names)}
                  onHide={() => onHideGroup(group.id)}
                  onToggleType={(name, enabled) => onToggleType(group.id, name, enabled)}
                />
              );
            })
            )}
          </div>
        </Section>

        <Section
          title="Hidden"
          collapsed={state.collapsedSections.hidden}
          onToggle={() => onToggleSection("hidden")}
        >
          {hiddenGroups.length === 0 ? (
            <p className="text-gray-400 px-1">No hidden categories</p>
          ) : (
            <ul className="space-y-2">
              {hiddenGroups.map((group) => (
                <li key={group.id} className="flex items-center justify-between px-1">
                  <span>{group.label}</span>
                  <button
                    type="button"
                    className="text-xs text-blue-600 hover:underline"
                    onClick={() => onUnhideGroup(group.id)}
                  >
                    Unhide
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {/* Desktop sidebar only: sticky footer while panel body scrolls */}
      <div className="hidden md:block shrink-0 border-t border-gray-200 bg-white px-3 py-2.5">
        <button
          type="button"
          className="w-full text-sm font-medium text-red-600 hover:text-red-700 hover:underline py-1.5 text-left"
          onClick={onResetFilters}
        >
          Reset filters
        </button>
      </div>
    </aside>
  );
}

function Section({
  title,
  collapsed,
  onToggle,
  children,
}: {
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-gray-100">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 text-left font-medium text-gray-700 hover:bg-gray-50"
      >
        {title}
        <span className="text-gray-400 text-xs">{collapsed ? "+" : "-"}</span>
      </button>
      {!collapsed && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}

function CategoryGroupSection({
  group,
  isOn,
  enabledTypes,
  onSetGroupTypes,
  onHide,
  onToggleType,
}: {
  group: CategoryGroup;
  isOn: boolean;
  enabledTypes: Set<string>;
  onSetGroupTypes: (displayNames: string[]) => void;
  onHide: () => void;
  onToggleType: (name: string, enabled: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const headerRef = useRef<HTMLInputElement>(null);
  const allNames = group.types.map((type) => type.displayName);
  const selectedCount = allNames.filter((name) => enabledTypes.has(name)).length;
  const allSelected = isOn && selectedCount === allNames.length;
  const someSelected = isOn && selectedCount > 0 && selectedCount < allNames.length;

  const toggleSubgroupTypes = (subgroupNames: string[], enabled: boolean) => {
    const next = new Set(enabledTypes);
    for (const name of subgroupNames) {
      if (enabled) next.add(name);
      else next.delete(name);
    }
    onSetGroupTypes(Array.from(next));
  };

  useEffect(() => {
    if (headerRef.current) {
      headerRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  return (
    <div className="group/card rounded border border-gray-100">
      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-gray-50">
        <input
          ref={headerRef}
          type="checkbox"
          checked={allSelected}
          onChange={(e) => onSetGroupTypes(e.target.checked ? allNames : [])}
          aria-label={`${allSelected ? "Deselect" : "Select"} all ${group.label}`}
        />
        <button
          type="button"
          className="flex-1 min-w-0 text-left font-medium truncate"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
        >
          {group.label}
        </button>
        <button
          type="button"
          className="text-xs text-gray-500 hover:text-gray-700 shrink-0 px-1.5 py-1 min-h-8 opacity-100 sm:opacity-0 sm:group-hover/card:opacity-100 transition-opacity"
          onClick={onHide}
        >
          Hide
        </button>
      </div>
      {expanded && (
        <div className="px-2 py-1 space-y-2">
          {(() => {
            const flatGroup = !hasSubgroupStructure(group.subgroups);
            const subgroups = flatGroup
              ? [{ id: "all", label: "All", types: group.types }]
              : mergeSubgroups(group.subgroups, group.types);
            const hasSubgroupStructureVisible = subgroups.some(
              (sg) => sg.id !== "all" && sg.id !== "other",
            );
            return subgroups.map((subgroup) => (
              <SubgroupSection
                key={subgroup.id}
                subgroup={subgroup}
                showLabel={hasSubgroupStructureVisible && subgroup.id !== "all"}
                isOn={isOn}
                enabledTypes={enabledTypes}
                onToggleSubgroupTypes={toggleSubgroupTypes}
                onToggleType={onToggleType}
              />
            ));
          })()}
        </div>
      )}
    </div>
  );
}

function SubgroupSection({
  subgroup,
  showLabel,
  isOn,
  enabledTypes,
  onToggleSubgroupTypes,
  onToggleType,
}: {
  subgroup: { id: string; label: string; types: { displayName: string; count: number }[] };
  showLabel: boolean;
  isOn: boolean;
  enabledTypes: Set<string>;
  onToggleSubgroupTypes: (names: string[], enabled: boolean) => void;
  onToggleType: (name: string, enabled: boolean) => void;
}) {
  const subgroupNames = subgroup.types.map((type) => type.displayName);
  const selectedCount = subgroupNames.filter((name) => enabledTypes.has(name)).length;
  const allSelected = isOn && subgroupNames.length > 0 && selectedCount === subgroupNames.length;

  if (subgroup.types.length === 0) {
    return null;
  }

  return (
    <div>
      {showLabel ? (
        <button
          type="button"
          className="w-full text-left text-xs font-medium text-gray-500 px-1 py-0.5 hover:text-gray-700"
          onClick={() => onToggleSubgroupTypes(subgroupNames, !allSelected)}
          aria-label={`${allSelected ? "Deselect" : "Select"} all ${subgroup.label}`}
        >
          {subgroup.label}
        </button>
      ) : null}
      <ul className="space-y-0.5">
        {subgroup.types.map((type) => (
          <li key={`${subgroup.id}-${type.displayName}`}>
            <label className="flex items-center gap-2 py-1.5 sm:py-0.5 cursor-pointer min-h-9 sm:min-h-0">
              <input
                type="checkbox"
                checked={enabledTypes.has(type.displayName)}
                onChange={(e) => onToggleType(type.displayName, e.target.checked)}
              />
              <span className="flex-1 truncate">{type.displayName}</span>
              <span className="text-gray-400 text-xs">{type.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TimeFilterSection({
  timeFilter,
  onSetTimeFilter,
}: {
  timeFilter: TimeFilter;
  onSetTimeFilter: (patch: Partial<TimeFilter>) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const { startHour, endHour } = timeFilterHours(timeFilter);
  const span = TIME_SLIDER_MAX - TIME_SLIDER_MIN;
  const startPct = ((startHour - TIME_SLIDER_MIN) / span) * 100;
  const endPct = ((endHour - TIME_SLIDER_MIN) / span) * 100;
  const ticks = timeSliderTickHours();
  const preset = timeFilter.preset;

  const applyHours = (nextStart: number, nextEnd: number) => {
    onSetTimeFilter(timeFilterFromHours(nextStart, nextEnd));
  };

  const setStart = (hour: number) => {
    applyHours(Math.max(TIME_SLIDER_MIN, Math.min(hour, endHour - 1)), endHour);
  };

  const setEnd = (hour: number) => {
    applyHours(startHour, Math.min(TIME_SLIDER_MAX, Math.max(hour, startHour + 1)));
  };

  const setPreset = (next: TimeFilterPreset) => {
    if (next === "custom") {
      onSetTimeFilter(timeFilterFromHours(startHour, endHour));
      return;
    }
    onSetTimeFilter(timeFilterFromPreset(next));
  };

  /** Track click: snap to step and move the nearer start/end thumb. */
  const applyTrackPointer = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const hour = hourFromTrackRatio((clientX - rect.left) / rect.width);
    if (closerTimeEndpoint(hour, startHour, endHour) === "start") {
      setStart(hour);
    } else {
      setEnd(hour);
    }
  };

  return (
    <div className="px-1 py-1 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-700">
          {formatHourLabel(startHour)} – {formatHourLabel(endHour)}
        </span>
        <label className="sr-only" htmlFor="time-preset">
          Time of day preset
        </label>
        <select
          id="time-preset"
          value={preset}
          onChange={(e) => setPreset(e.target.value as TimeFilterPreset)}
          className="text-[11px] text-gray-700 bg-white border border-gray-200 rounded px-1.5 py-0.5 max-w-[7.5rem]"
        >
          {TIME_PRESET_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
          <option value="custom">Custom</option>
        </select>
      </div>

      <div
        ref={trackRef}
        className="relative h-7 cursor-pointer"
        onPointerDown={(e) => {
          // Thumbs keep pointer-events; only handle bare track clicks.
          if ((e.target as HTMLElement).closest("input")) return;
          e.preventDefault();
          applyTrackPointer(e.clientX);
        }}
      >
        <div className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gray-200" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gray-700"
          style={{ left: `${startPct}%`, right: `${100 - endPct}%` }}
        />
        {ticks.map((hour) => {
          const pct = ((hour - TIME_SLIDER_MIN) / span) * 100;
          return (
            <div
              key={hour}
              className="pointer-events-none absolute top-1/2 w-px h-2.5 -translate-y-1/2 bg-gray-300"
              style={{ left: `${pct}%` }}
              aria-hidden="true"
            />
          );
        })}
        <input
          type="range"
          min={TIME_SLIDER_MIN}
          max={TIME_SLIDER_MAX}
          step={1}
          value={startHour}
          aria-label="Earliest class start"
          className="time-range-thumb absolute inset-0 w-full appearance-none bg-transparent"
          style={{ zIndex: startHour > endHour - 2 ? 5 : 3 }}
          onChange={(e) => setStart(Number(e.target.value))}
        />
        <input
          type="range"
          min={TIME_SLIDER_MIN}
          max={TIME_SLIDER_MAX}
          step={1}
          value={endHour}
          aria-label="Latest class start"
          className="time-range-thumb absolute inset-0 w-full appearance-none bg-transparent"
          style={{ zIndex: 4 }}
          onChange={(e) => setEnd(Number(e.target.value))}
        />
      </div>

      <div className="relative h-3 text-[10px] text-gray-400">
        {ticks.map((hour) => {
          const pct = ((hour - TIME_SLIDER_MIN) / span) * 100;
          const align =
            hour === TIME_SLIDER_MIN
              ? "translate-x-0"
              : hour === TIME_SLIDER_MAX
                ? "-translate-x-full"
                : "-translate-x-1/2";
          return (
            <span
              key={hour}
              className={`absolute top-0 whitespace-nowrap ${align}`}
              style={{ left: `${pct}%` }}
            >
              {formatHourLabel(hour)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
