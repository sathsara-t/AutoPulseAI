import { CalendarClock, ClipboardList } from "lucide-react";
import StatusBadge from "./StatusBadge";

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatTotal(value) {
  const total = Number(value);
  return Number.isFinite(total)
    ? `Rs. ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : "Not available";
}

function serviceNames(booking) {
  const packages = booking.packages?.map((item) => item?.name).filter(Boolean) ?? [];
  if (packages.length) return packages.join(", ");
  return booking.package?.name || "Service details unavailable";
}

export default function ServiceHistoryTable({ bookings, emptyMessage }) {
  if (bookings.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber/15 text-amber-700 dark:text-amber-400">
          <ClipboardList size={26} aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-xl text-fg">No service history yet</h2>
        <p className="mt-2 max-w-md text-sm text-mist">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="font-display text-xl text-fg">Service records</h2>
          <p className="mt-1 text-sm text-mist">
            {bookings.length} booking{bookings.length === 1 ? "" : "s"} on record
          </p>
        </div>
        <CalendarClock className="text-mist" size={21} aria-hidden="true" />
      </div>
      <div className="overflow-auto">
        <table className="min-w-[58rem] w-full text-left text-sm">
          <thead className="bg-canvas text-xs uppercase tracking-wide text-mist">
            <tr>
              <th className="px-4 py-3 font-medium">Date and time</th>
              <th className="px-4 py-3 font-medium">Vehicle</th>
              <th className="px-4 py-3 font-medium">Service center</th>
              <th className="px-4 py-3 font-medium">Services</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id} className="border-t border-line align-middle hover:bg-canvas/80">
                <td className="whitespace-nowrap px-4 py-4">
                  <p className="font-medium text-fg">{formatDate(booking.scheduled_date)}</p>
                  <p className="mt-1 text-xs text-mist">{booking.time_slot || "Time not set"}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-4">
                  <p className="font-medium text-fg">
                    {booking.license_plate || booking.vehicle?.license_plate || "Vehicle unavailable"}
                  </p>
                  {booking.vehicle?.make && booking.vehicle?.model && (
                    <p className="mt-1 text-xs text-mist">
                      {booking.vehicle.make} {booking.vehicle.model}
                    </p>
                  )}
                </td>
                <td className="max-w-[13rem] px-4 py-4 text-fg">
                  {booking.center?.name || "Center unavailable"}
                </td>
                <td className="max-w-[18rem] px-4 py-4 text-fg">{serviceNames(booking)}</td>
                <td className="whitespace-nowrap px-4 py-4">
                  <StatusBadge status={booking.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-fg">
                  {formatTotal(booking.total_price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}