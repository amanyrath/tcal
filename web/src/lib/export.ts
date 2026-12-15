import { deflate } from "pako";
import type { AppState } from "../types/state";
import { normalizeGroupId } from "./groupIds";

interface FilterBundle {
  g?: string[];
  t?: string[];
  h?: string[];
  o?: string[];
  p?: 1;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function encodeFilterBundle(bundle: FilterBundle): string {
  const json = JSON.stringify(bundle);
  const compressed = deflate(new TextEncoder().encode(json));
  return base64UrlEncode(compressed);
}

function enabledTypeFilters(state: AppState): string[] {
  const types = new Set<string>();
  for (const groupId of Object.keys(state.enabledTypes)) {
    if (state.hiddenGroups.includes(groupId) || state.offGroups.includes(groupId)) {
      continue;
    }
    for (const eventType of state.enabledTypes[groupId] ?? []) {
      types.add(eventType.toLowerCase());
    }
  }
  return Array.from(types);
}

function buildIcsUrl(baseUrl: string, params: URLSearchParams): string {
  const query = params.toString();
  return `${baseUrl}/calendar.ics${query ? `?${query}` : ""}`;
}

/** Gym + category filters only — time-of-day slider is UI-only and never exported. */
function buildExportParams(
  state: AppState,
  options: { gymKey?: string; noGymPrefix?: boolean } = {},
): URLSearchParams {
  const gyms = options.gymKey ? [options.gymKey] : state.activeGyms;
  const types = enabledTypeFilters(state);
  const noGymPrefix = options.noGymPrefix ?? false;
  const needsBundle =
    types.length > 0 ||
    noGymPrefix ||
    state.hiddenGroups.length > 0 ||
    state.offGroups.length > 0;

  if (!needsBundle) {
    const params = new URLSearchParams();
    if (gyms.length > 0) {
      params.set("gym", gyms.join(","));
    }
    return params;
  }

  const bundle: FilterBundle = {};
  if (gyms.length > 0) {
    bundle.g = gyms;
  }
  if (types.length > 0) {
    bundle.t = types;
  }
  if (state.hiddenGroups.length > 0) {
    bundle.h = state.hiddenGroups.map(normalizeGroupId);
  }
  if (state.offGroups.length > 0) {
    bundle.o = state.offGroups.map(normalizeGroupId);
  }
  if (noGymPrefix) {
    bundle.p = 1;
  }

  const params = new URLSearchParams();
  params.set("f", encodeFilterBundle(bundle));
  return params;
}

export function buildExportUrl(state: AppState, baseUrl = ""): string {
  return buildIcsUrl(baseUrl, buildExportParams(state));
}

export function buildGymExportUrl(gymKey: string, state: AppState, baseUrl = ""): string {
  return buildIcsUrl(baseUrl, buildExportParams(state, { gymKey, noGymPrefix: true }));
}

function toWebcalUrl(icsUrl: string): string {
  const parsed = new URL(icsUrl);
  const queryParts: string[] = [];
  parsed.searchParams.forEach((value, key) => {
    queryParts.push(`${key}=${value}`);
  });
  const query = queryParts.join("&");
  return `webcal://${parsed.host}${parsed.pathname}${query ? `?${query}` : ""}`;
}

export function buildGoogleCalendarUrl(icsUrl: string): string {
  const webcal = toWebcalUrl(icsUrl);
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
}

/** Public origin for export feeds. Google Calendar cannot fetch localhost. */
export function resolveExportBaseUrl(origin: string): string {
  const configured = import.meta.env.VITE_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  // Local/dev always uses the deployed feed host so subscribe links work.
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return "https://touchstonecal.vercel.app";
  }
  return origin.replace(/\/$/, "");
}
