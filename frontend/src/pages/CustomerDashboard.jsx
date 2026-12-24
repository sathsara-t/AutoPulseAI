import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import StatusBadge from "../components/StatusBadge";
import StatusStepper from "../components/StatusStepper";
import { useNotifications } from "../context/NotificationContext";
import { bookingServiceNames } from "../utils/booking";

const IN_PROGRESS_STATUSES = ["checked_in", "in_progress", "quality_check", "ready"];

const BOOKING_FILTERS = [
  { id: "all", label: "All" },
  { id: "booked", label: "Booked" },
  { id: "in_progress", label: "In progress" },
  { id: "completed", label: "Completed" },
];

function matchesBookingFilter(booking, filter) {
  if (filter === "all") return true;
  if (filter === "booked") return booking.status === "booked";
  if (filter === "in_progress") return IN_PROGRESS_STATUSES.includes(booking.status);
  if (filter === "completed") return booking.status === "completed";
  return true;
}

export default function CustomerDashboard() {
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState("all");
  const { liveStatus } = useNotifications();

  const load = async () => {
    const [vehicleRes, bookingRes] = await Promise.all([api.get("/vehicles"), api.get("/bookings")]);
    setVehicles(vehicleRes.data);
    setBookings(bookingRes.data);
  };

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!liveStatus) return;
    setBookings((current) =>
      current.map((booking) =>
        booking.id === liveStatus.bookingId ? { ...booking, status: liveStatus.status } : booking
      )
    );
  }, [liveStatus]);

  const statusRank = {
    ready: 5,
    quality_check: 4,
    in_progress: 3,
    checked_in: 2,
    booked: 1,
  };
  const active = [...bookings]
    .filter((booking) => !["completed", "cancelled"].includes(booking.status))
    .sort((a, b) => (statusRank[b.status] || 0) - (statusRank[a.status] || 0))[0];

  const filteredBookings = bookings.filter((booking) => matchesBookingFilter(booking, bookingFilter));
  const filterCounts = BOOKING_FILTERS.reduce((counts, filter) => {
    counts[filter.id] = bookings.filter((booking) => matchesBookingFilter(booking, filter.id)).length;
    return counts;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-amber">Customer dashboard</p>
          <h1 className="font-display text-4xl text-fg">Your service pulse</h1>
        </div>
        <Link className="btn-primary" to="/book">
          Book a service
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-mist">Vehicles</p>
          <p className="mt-2 font-display text-4xl text-fg">{vehicles.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-mist">Open bookings</p>
          <p className="mt-2 font-display text-4xl text-fg">
            {bookings.filter((item) => !["completed", "cancelled"].includes(item.status)).length}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-mist">Next appointment</p>
          <p className="mt-2 text-lg text-fg">
            {active ? `${active.scheduled_date} · ${active.time_slot}` : "None scheduled"}
          </p>
        </div>
      </div>

      {active && (
        <section className="card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-fg">Live service progress</h2>
              <p className="text-sm text-mist">
                {active.vehicle?.make} {active.vehicle?.model} · {bookingServiceNames(active)} · {active.center?.name}
              </p>
            </div>
            <StatusBadge status={active.status} />
          </div>
          <StatusStepper status={active.status} />
        </section>
      )}

      <section className="card p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl text-fg">Booking summaries</h2>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings">
            {BOOKING_FILTERS.map((filter) => {
              const selected = bookingFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                    selected ? "bg-amber text-carbon" : "border border-line bg-panel text-fg hover:border-amber"
                  }`}
                  onClick={() => setBookingFilter(filter.id)}
                >
                  {filter.label}
                  <span className={`ml-1.5 ${selected ? "text-carbon/70" : "text-mist"}`}>{filterCounts[filter.id]}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {bookings.length === 0 && <p className="text-sm text-mist">No bookings yet.</p>}
          {bookings.length > 0 && filteredBookings.length === 0 && (
            <p className="text-sm text-mist">No bookings in this filter.</p>
          )}
          {filteredBookings.map((booking) => (
            <article key={booking.id} className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-amber">Booking #{booking.id}</p>
                  <p className="mt-1 font-semibold text-fg">{bookingServiceNames(booking)}</p>
                  <p className="text-sm text-mist">
                    {booking.vehicle?.make} {booking.vehicle?.model} · {booking.license_plate}
                  </p>
                  <p className="text-sm text-mist">
                    {booking.center?.name} · {booking.scheduled_date} · {booking.time_slot}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge status={booking.status} />
                  <p className="mt-2 text-sm font-medium text-fg">
                    LKR {Number(booking.total_price).toLocaleString()}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {vehicles.map((vehicle) => (
          <article key={vehicle.id} className="card p-5">
            <p className="text-xs text-amber">{vehicle.license_plate}</p>
            <h3 className="font-display text-2xl text-fg">
              {vehicle.make} {vehicle.model}
            </h3>
            <p className="text-sm text-mist">{vehicle.current_mileage_km.toLocaleString()} km</p>
            <Link className="btn-ghost mt-4" to={`/ai?vehicle=${vehicle.id}`}>
              Run AI advisor
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}
