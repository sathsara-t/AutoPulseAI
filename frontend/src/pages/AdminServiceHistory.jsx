import { useEffect, useState } from "react";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import apiClient from "../api/client";
import ServiceHistoryTable from "../components/ServiceHistoryTable";

export default function AdminServiceHistory() {
  const { userId } = useParams();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiClient
      .get("/admin/bookings")
      .then((res) =>
        setHistory(res.data.filter((booking) => String(booking.user_id) === userId))
      )
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return <div className="card p-6 text-mist" role="status">Loading customer service history…</div>;
  }

  const customerName = history[0]?.customer_name;

  return (
    <div className="space-y-6">
      <Link to="/admin/directory" className="btn-ghost inline-flex items-center gap-2">
        <ArrowLeft size={16} aria-hidden="true" /> Back to customers
      </Link>
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber/15 text-amber-700 dark:text-amber-400">
          <ClipboardList size={23} aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-display text-3xl text-fg">Customer service history</h1>
          <p className="mt-1 text-sm text-mist">
            {customerName || `Customer #${userId}`} · Review bookings and service details.
          </p>
        </div>
      </div>
      {error ? (
        <div className="card border border-rose-300 p-5 text-rose-700 dark:border-rose-500/40 dark:text-rose-300" role="alert">
          We couldn’t load this customer’s service history. Please try again later.
        </div>
      ) : (
        <ServiceHistoryTable
          bookings={history}
          emptyMessage="There are no bookings recorded for this customer yet."
        />
      )}
    </div>
  );
}
