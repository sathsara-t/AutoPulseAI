import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import StatusBadge from "../components/StatusBadge";
import StatusStepper from "../components/StatusStepper";
import { useNotifications } from "../context/NotificationContext";
import { apiErrorMessage, bookingServiceNames } from "../utils/booking";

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
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [actionError, setActionError] = useState("");
  const [deleting, setDeleting] = useState(false);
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

  const openBookings = bookings.filter((item) => !["completed", "cancelled"].includes(item.status));
  const today = new Date().toISOString().slice(0, 10);
  const upcomingBookings = openBookings.filter((item) => item.scheduled_date >= today);
  const nextAppointment = [...(upcomingBookings.length ? upcomingBookings : openBookings)].sort((a, b) =>
    `${a.scheduled_date} ${a.time_slot}`.localeCompare(`${b.scheduled_date} ${b.time_slot}`)
  )[0];

  const removeBooking = async () => {
    if (!pendingDelete) return;
    setActionError("");
    setDeleting(true);
    try {
      await api.delete(`/bookings/${pendingDelete.id}`);
      if (selectedBookingId === pendingDelete.id) setSelectedBookingId(null);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setActionError(apiErrorMessage(err, "Could not delete booking"));
    } finally {
      setDeleting(false);
    }
  };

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
          <p className="mt-2 font-display text-4xl text-fg">{openBookings.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-mist">Next appointment</p>
          <p className="mt-2 text-lg text-fg">
            {nextAppointment ? `${nextAppointment.scheduled_date} · ${nextAppointment.time_slot}` : "None scheduled"}
          </p>
        </div>
      </div>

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
        {actionError && <p className="mt-3 text-sm text-rose-600">{actionError}</p>}
        <div className="mt-4 space-y-3">
          {bookings.length === 0 && <p className="text-sm text-mist">No bookings yet.</p>}
          {bookings.length > 0 && filteredBookings.length === 0 && (
            <p className="text-sm text-mist">No bookings in this filter.</p>
          )}
          {filteredBookings.map((booking) => {
            const selected = booking.id === selectedBookingId;
            return (
              <article
                key={booking.id}
                className={`overflow-hidden rounded-xl border transition ${
                  selected ? "border-amber bg-amber/10" : "border-line"
                }`}
              >
                <button
                  type="button"
                  className="w-full p-4 text-left"
                  aria-expanded={selected}
                  onClick={() => setSelectedBookingId(selected ? null : booking.id)}
                >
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
                      <p className="mt-2 text-xs font-semibold text-amber">
                        {selected ? "Click to hide live progress" : "Click to view live progress"}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={booking.status} />
                      <p className="mt-2 text-sm font-medium text-fg">
                        LKR {Number(booking.total_price).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </button>
                {booking.status === "booked" && (
                  <div className="flex flex-wrap gap-2 px-4 pb-4">
                    <Link className="btn-ghost" to={`/book?edit=${booking.id}`}>
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="btn-ghost text-rose-600"
                      onClick={() => {
                        setActionError("");
                        setPendingDelete(booking);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
                {selected && (
                  <div className="border-t border-amber/30 px-4 pb-4 pt-4">
                    <p className="mb-3 text-sm font-semibold text-fg">Live service progress</p>
                    <StatusStepper status={booking.status} />
                  </div>
                )}
              </article>
            );
          })}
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

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/50 p-4"
          onClick={() => {
            if (!deleting) setPendingDelete(null);
          }}
        >
          <section
            className="card w-full max-w-md p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-booking-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-booking-title" className="font-display text-3xl text-fg">
              Delete this booking?
            </h2>
            <p className="mt-2 text-sm text-mist">
              Booking #{pendingDelete.id} for {pendingDelete.scheduled_date} at {pendingDelete.time_slot} will be
              removed. This cannot be undone.
            </p>
            {actionError && <p className="mt-3 text-sm text-rose-600">{actionError}</p>}
            <div className="mt-5 flex gap-2">
              <button className="btn-primary" type="button" onClick={removeBooking} disabled={deleting}>
                {deleting ? "Deleting..." : "Delete booking"}
              </button>
              <button className="btn-ghost" type="button" onClick={() => setPendingDelete(null)} disabled={deleting}>
                Keep booking
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
