import { useEffect, useState } from "react";
import api from "../api/client";
import StatusBadge from "../components/StatusBadge";
import { useNotifications } from "../context/NotificationContext";
import { bookingServiceNames } from "../utils/booking";
import { formatLabel } from "../utils/labels";

const STATUSES = ["booked", "checked_in", "in_progress", "quality_check", "ready", "completed", "cancelled"];

export default function AdminDashboard() {
  const [kpis, setKpis] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [filters, setFilters] = useState({ status: "", date: "", q: "" });
  const { liveBooking } = useNotifications();

  const load = async () => {
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.date) params.date = filters.date;
    if (filters.q) params.q = filters.q;
    const [kpiRes, bookingRes, customerRes, metricRes] = await Promise.all([
      api.get("/admin/kpis"),
      api.get("/admin/bookings", { params }),
      api.get("/admin/customers"),
      api.get("/admin/model-health"),
    ]);
    setKpis(kpiRes.data);
    setBookings(bookingRes.data);
    setCustomers(customerRes.data);
    setMetrics(metricRes.data);
  };

  useEffect(() => {
    load().catch(() => undefined);
  }, [filters, liveBooking]);

  const updateStatus = async (id, status) => {
    await api.patch(`/admin/bookings/${id}/status`, { status });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-amber">Admin dashboard</p>
        <h1 className="font-display text-4xl text-carbon">Workshop operations</h1>
      </div>

      {kpis && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Today's Bookings", kpis.todays_bookings],
            ["Cars In Bay", kpis.cars_in_bay],
            ["Ready for Pickup", kpis.ready_for_pickup],
            ["AI Recommendations Generated", kpis.ai_recommendations_generated],
          ].map(([label, value]) => (
            <div key={label} className="card p-5">
              <p className="text-sm text-mist">{label}</p>
              <p className="mt-2 font-display text-4xl text-carbon">{value}</p>
            </div>
          ))}
        </div>
      )}

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap gap-3">
          <select className="input max-w-48" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatLabel(status)}
              </option>
            ))}
          </select>
          <input className="input max-w-48" type="date" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
          <input
            className="input max-w-xs"
            placeholder="Search plate or customer"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-mist">
              <tr>
                <th className="py-2">When</th>
                <th>Customer</th>
                <th>Plate</th>
                <th>Package</th>
                <th>Center</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id} className="border-t border-line">
                  <td className="py-3">
                    {booking.scheduled_date} {booking.time_slot}
                  </td>
                  <td>{booking.customer_name}</td>
                  <td>{booking.license_plate}</td>
                  <td>{bookingServiceNames(booking)}</td>
                  <td>{booking.center?.name}</td>
                  <td>
                    <div className="flex min-w-48 flex-col items-start gap-2 py-2">
                      <StatusBadge status={booking.status} />
                      <select
                        className="input min-w-40"
                        value={booking.status}
                        onChange={(e) => updateStatus(booking.id, e.target.value)}
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {formatLabel(status)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-2xl text-carbon">Customer & vehicle directory</h2>
          <div className="mt-4 space-y-4">
            {customers.map((customer) => (
              <article key={customer.id} className="rounded-xl border border-line p-4">
                <p className="font-semibold">{customer.name}</p>
                <p className="text-sm text-mist">{customer.email}</p>
                <ul className="mt-2 text-sm">
                  {customer.vehicles.map((vehicle) => (
                    <li key={vehicle.id}>
                      {vehicle.make} {vehicle.model} · {vehicle.license_plate} · {vehicle.current_mileage_km.toLocaleString()} km
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-display text-2xl text-carbon">AI model health</h2>
          {metrics && (
            <div className="mt-4 space-y-3 text-sm">
              <p>Accuracy: {(metrics.accuracy * 100).toFixed(1)}%</p>
              <p>F1-score: {(metrics.f1_score * 100).toFixed(1)}%</p>
              <p>Active LLM provider: {formatLabel(metrics.ai_provider)}</p>
              <div className="space-y-2">
                {Object.entries(metrics.feature_importances || {}).map(([name, value]) => (
                  <div key={name}>
                    <div className="flex justify-between text-xs text-mist">
                      <span>{formatLabel(name)}</span>
                      <span>{(value * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-amber" style={{ width: `${value * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
