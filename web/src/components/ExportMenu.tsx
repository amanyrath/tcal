import { useMemo, useState } from "react";
import type { AppState } from "../types/state";
import {
  buildExportUrl,
  buildGymExportUrl,
  buildGoogleCalendarUrl,
  resolveExportBaseUrl,
} from "../lib/export";
import { orderGyms } from "../lib/gyms";

interface ExportMenuProps {
  state: AppState;
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path d="M7 4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H7Zm0-2h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z" />
      <path d="M3 8a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2H7a4 4 0 0 1-4-4V8Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.25a1 1 0 0 1-1.414 0l-3.25-3.25a1 1 0 1 1 1.414-1.414l2.543 2.543 6.543-6.543a1 1 0 0 1 1.414 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function IcalIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path d="M5.25 3A2.25 2.25 0 0 0 3 5.25v9.5A2.25 2.25 0 0 0 5.25 17h9.5A2.25 2.25 0 0 0 17 14.75v-9.5A2.25 2.25 0 0 0 14.75 3H5.25ZM4.5 5.25a.75.75 0 0 1 .75-.75h1.5v.75a.75.75 0 0 0 1.5 0V4.5h3v.75a.75.75 0 0 0 1.5 0V4.5h1.5a.75.75 0 0 1 .75.75v2.25H4.5V5.25Zm0 4.5h11v5a.75.75 0 0 1-.75.75h-9.5a.75.75 0 0 1-.75-.75v-5Z" />
    </svg>
  );
}

function GoogleCalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path d="M6 2a1 1 0 0 0-1 1v1H4.5A2.5 2.5 0 0 0 2 6.5v9A2.5 2.5 0 0 0 4.5 18h11a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 15.5 4H15V3a1 1 0 1 0-2 0v1H7V3a1 1 0 0 0-1-1Zm9.5 5H4.5a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5v-7a.5.5 0 0 0-.5-.5Z" />
      <path d="M10.25 9.5a.75.75 0 0 0-1.5 0v2.19l-.72-.72a.75.75 0 1 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l2-2a.75.75 0 1 0-1.06-1.06l-.72.72V9.5Z" />
    </svg>
  );
}

const actionButtonClass =
  "inline-flex flex-col items-center justify-center gap-0.5 min-w-[3.25rem] px-1.5 py-1 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900";

interface FeedRowProps {
  label: string;
  url: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (key: string, url: string) => void;
}

function FeedRow({ label, url, copyKey, copiedKey, onCopy }: FeedRowProps) {
  const copied = copiedKey === copyKey;

  return (
    <div className="flex items-center gap-2 py-2 border-b border-gray-100 last:border-b-0">
      <p className="min-w-0 flex-1 text-sm font-medium text-gray-900">{label}</p>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onCopy(copyKey, url)}
          className={actionButtonClass}
          aria-label={copied ? "Copied link" : "Copy link"}
          title={copied ? "Copied" : "Copy link"}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          <span className="text-[10px] font-medium leading-none">{copied ? "Copied" : "Link"}</span>
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={actionButtonClass}
          aria-label="Open iCal feed"
          title="Open iCal feed"
        >
          <IcalIcon />
          <span className="text-[10px] font-medium leading-none">iCal</span>
        </a>
        <a
          href={buildGoogleCalendarUrl(url)}
          target="_blank"
          rel="noopener noreferrer"
          className={actionButtonClass}
          aria-label="Subscribe in Google Calendar"
          title="Subscribe in Google Calendar"
        >
          <GoogleCalendarIcon />
          <span className="text-[10px] font-medium leading-none">Google</span>
        </a>
      </div>
    </div>
  );
}

export function ExportMenu({ state }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const baseUrl = resolveExportBaseUrl(window.location.origin);
  const combinedUrl = buildExportUrl(state, baseUrl);

  const activeGyms = useMemo(() => {
    const active = new Set(state.activeGyms);
    return orderGyms(state.gymOrder).filter((gym) => active.has(gym.key));
  }, [state.activeGyms, state.gymOrder]);

  const copyUrl = async (key: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 text-sm font-medium bg-gray-900 text-white rounded-md hover:bg-gray-800"
      >
        Export
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Export calendar"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Export Calendar</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                x
              </button>
            </div>

            <div className="overflow-y-auto px-4 py-3">
              <p className="text-xs text-gray-500 mb-3">
                Feeds use your current gym and category filters (not the time-of-day slider).
                New or updated calendars may take a few minutes to load; refresh your calendar
                app to verify the update.
              </p>

              {activeGyms.length > 0 && (
                <section className="mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">
                    Gym calendars
                  </h3>
                  <p className="text-xs text-gray-500 mb-2">
                    One calendar per selected gym. Class titles omit the gym name.
                  </p>
                  {activeGyms.map((gym) => (
                    <FeedRow
                      key={gym.key}
                      label={`${gym.shortName} Calendar`}
                      url={buildGymExportUrl(gym.key, state, baseUrl)}
                      copyKey={gym.key}
                      copiedKey={copiedKey}
                      onCopy={copyUrl}
                    />
                  ))}
                </section>
              )}

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">
                  Combined
                </h3>
                <p className="text-xs text-gray-500 mb-2">
                  All selected gyms in one calendar. Titles use short gym tags like [PP], [IW],
                  [GW].
                </p>
                <FeedRow
                  label="Touchstone Calendar"
                  url={combinedUrl}
                  copyKey="combined"
                  copiedKey={copiedKey}
                  onCopy={copyUrl}
                />
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
