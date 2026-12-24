import { useEffect, useState } from "react";
import api from "../api/client";
import StatusSelect from "../components/StatusSelect";
import { useNotifications } from "../context/NotificationContext";
import { bookingServiceNames } from "../utils/booking";
import { formatLabel } from "../utils/labels";

const STATUSES = ["booked", "checked_in", "in_progress", "quality_check", "ready", "completed", "cancelled"];

export default function AdminDashboard() {
  const [kpis, setKpis] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [filters, setFilters] = useState({ status: "", date: "", q: "" });
  const { liveBooking } = useNotifications();

  const load = async () => {
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.date) params.date = filters.date;
    if (filters.q) params.q = filters.q;
    const [kpiRes, bookingRes, metricRes] = await Promise.all([
      api.get("/admin/kpis"),
      api.get("/admin/bookings", { params }),
      api.get("/admin/model-health"),
    ]);
    setKpis(kpiRes.data);
    setBookings(bookingRes.data);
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
        <h1 className="font-display text-4xl text-fg">Workshop operations</h1>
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
              <p className="mt-2 font-display text-4xl text-fg">{value}</p>
            </div>
          ))}
        </div>
      )}

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line p-5">
          <div>
            <h2 className="font-display text-2xl text-fg">Appointments</h2>
            <p className="text-sm text-mist">{bookings.length} booking{bookings.length === 1 ? "" : "s"} in this view</p>
          </div>
          <div className="grid w-full gap-3 sm:grid-cols-3 lg:w-auto lg:min-w-[36rem]">
            <StatusSelect
              className="w-full"
              value={filters.status}
              statuses={STATUSES}
              includeAll
              onChange={(status) => setFilters({ ...filters, status })}
            />
            <input
              className="input"
              type="date"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
            <input
              className="input"
              placeholder="Search plate or customer"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            />
          </div>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase tracking-wide text-mist">
              <tr>
                <th className="px-3 py-3 font-medium">When</th>
                <th className="px-3 py-3 font-medium">Customer</th>
                <th className="px-3 py-3 font-medium">Vehicle</th>
                <th className="px-3 py-3 font-medium">Service</th>
                <th className="px-3 py-3 font-medium">Center</th>
                <th className="px-3 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 && (
                <tr>
                  <td className="px-3 py-8 text-sm text-mist" colSpan={6}>
                    No bookings match these filters.
                  </td>
                </tr>
              )}
              {bookings.map((booking) => (
                <tr key={booking.id} className="border-t border-line align-middle hover:bg-canvas/80">
                  <td className="whitespace-nowrap px-3 py-3">
                    <p className="font-medium text-fg">{booking.scheduled_date}</p>
                    <p className="text-xs text-mist">{booking.time_slot}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <p className="font-medium text-fg">{booking.customer_name}</p>
                    <p className="text-xs text-mist">#{booking.id}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-fg">{booking.license_plate}</td>
                  <td className="max-w-[11rem] px-3 py-3 text-fg">{bookingServiceNames(booking)}</td>
                  <td className="max-w-[9rem] px-3 py-3 text-mist">{booking.center?.name}</td>
                  <td className="px-3 py-3">
                    <StatusSelect
                      value={booking.status}
                      statuses={STATUSES}
                      onChange={(status) => updateStatus(booking.id, status)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-display text-2xl text-fg">AI model health</h2>
        {metrics && (
          <div className="mt-4 grid gap-6 lg:grid-cols-[16rem_1fr]">
            <div className="space-y-3 text-sm">
              <p>Accuracy: {(metrics.accuracy * 100).toFixed(1)}%</p>
              <p>F1-score: {(metrics.f1_score * 100).toFixed(1)}%</p>
              <p>Active LLM provider: {formatLabel(metrics.ai_provider)}</p>
            </div>
            <div className="space-y-2">
              {Object.entries(metrics.feature_importances || {}).map(([name, value]) => (
                <div key={name}>
                  <div className="flex justify-between text-xs text-mist">
                    <span>{formatLabel(name)}</span>
                    <span>{(value * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-track">
                    <div className="h-2 rounded-full bg-amber" style={{ width: `${value * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
