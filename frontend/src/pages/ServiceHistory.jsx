import { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import apiClient from "../api/client";
import ServiceHistoryTable from "../components/ServiceHistoryTable";

export default function ServiceHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiClient
      .get("/bookings")
      .then((res) => setHistory(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="card flex items-center gap-3 p-6 text-mist" role="status">Loading your service history…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber/15 text-amber-700 dark:text-amber-400">
          <ClipboardList size={23} aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-display text-3xl text-fg">Service history</h1>
          <p className="mt-1 text-sm text-mist">Review your bookings, service details, and totals.</p>
        </div>
      </div>
      {error ? (
        <div className="card border border-rose-300 p-5 text-rose-700 dark:border-rose-500/40 dark:text-rose-300" role="alert">
          We couldn’t load your service history. Please try again later.
        </div>
      ) : (
        <ServiceHistoryTable
          bookings={history}
          emptyMessage="Your completed and upcoming bookings will appear here."
        />
      )}
    </div>
  );
}
