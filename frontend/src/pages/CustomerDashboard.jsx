import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import StatusStepper from "../components/StatusStepper";
import { useNotifications } from "../context/NotificationContext";
import { formatLabel } from "../utils/labels";

export default function CustomerDashboard() {
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-amber">Customer dashboard</p>
          <h1 className="font-display text-4xl text-carbon">Your service pulse</h1>
        </div>
        <Link className="btn-primary" to="/book">
          Book a service
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-mist">Vehicles</p>
          <p className="mt-2 font-display text-4xl text-carbon">{vehicles.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-mist">Open bookings</p>
          <p className="mt-2 font-display text-4xl text-carbon">
            {bookings.filter((item) => !["completed", "cancelled"].includes(item.status)).length}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-mist">Next appointment</p>
          <p className="mt-2 text-lg text-carbon">
            {active ? `${active.scheduled_date} · ${active.time_slot}` : "None scheduled"}
          </p>
        </div>
      </div>

      {active && (
        <section className="card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-carbon">Live service progress</h2>
              <p className="text-sm text-mist">
                {active.vehicle?.make} {active.vehicle?.model} · {active.package?.name} · {active.center?.name}
              </p>
            </div>
            <span className="badge bg-emerald-50 text-live">{formatLabel(active.status)}</span>
          </div>
          <StatusStepper status={active.status} />
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        {vehicles.map((vehicle) => (
          <article key={vehicle.id} className="card p-5">
            <p className="text-xs text-amber">{vehicle.license_plate}</p>
            <h3 className="font-display text-2xl text-carbon">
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
