import type { CalendarEvent } from "../types/events";

interface EventDetailPopoverProps {
  event: CalendarEvent;
  onClose: () => void;
}

function formatClock(value: string): string {
  const [, time = "00:00:00"] = value.split(" ");
  const [hours, minutes] = time.split(":");
  const h = Number(hours);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${minutes} ${suffix}`;
}

function formatTimeRange(start: string, end: string): string {
  return `${formatClock(start)} - ${formatClock(end)}`;
}

/** Matches official site copy: "Booking opens Dec 15, 12:00 PM". */
function formatBookingOpens(value: string): string {
  const [datePart = "", timePart = "00:00:00"] = value.split(" ");
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return value;
  const date = new Date(year, month - 1, day);
  const monthLabel = date.toLocaleString("en-US", { month: "short" });
  const [hours, minutes] = timePart.split(":");
  const h = Number(hours);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${monthLabel} ${day}, ${hour12}:${minutes} ${suffix}`;
}

export function EventDetailPopover({ event, onClose }: EventDetailPopoverProps) {
  const titleUrl = event.infoUrl || event.sourceUrl || null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-xl max-w-sm w-full p-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Event details"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h3 className={`font-semibold ${titleUrl ? "" : "text-gray-900"}`}>
              {titleUrl ? (
                <a
                  href={titleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0000EE] underline underline-offset-2 hover:text-[#0000CC] visited:text-[#0000EE]"
                >
                  {event.title}
                </a>
              ) : (
                event.title
              )}
            </h3>
            <p className="text-sm text-gray-500">{event.gymName}</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            x
          </button>
        </div>
        <dl className="space-y-2 text-sm">
          <div>
            <dt className="text-gray-500">Time</dt>
            <dd>{formatTimeRange(event.start, event.end)}</dd>
          </div>
          {event.instructor && (
            <div>
              <dt className="text-gray-500">Instructor</dt>
              <dd>{event.instructor}</dd>
            </div>
          )}
          {event.capacity && (
            <div>
              <dt className="text-gray-500">Availability</dt>
              <dd>{event.capacity}</dd>
            </div>
          )}
          {event.bookingOpensAt ? (
            <div>
              <dt className="text-gray-500">Booking</dt>
              <dd>Booking opens {formatBookingOpens(event.bookingOpensAt)}</dd>
            </div>
          ) : null}
          {event.description && (
            <div>
              <dt className="text-gray-500">Description</dt>
              <dd className="text-gray-700">{event.description}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}
