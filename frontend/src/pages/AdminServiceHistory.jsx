import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import apiClient from "../api/client";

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

  if (loading) return <div>Loading service history...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Service History for User #{userId}</h2>
      {history.length === 0 ? (
        <div>No service history found.</div>
      ) : (
        <table className="min-w-full border">
          <thead>
            <tr>
              <th className="border px-2 py-1">Date</th>
              <th className="border px-2 py-1">Vehicle</th>
              <th className="border px-2 py-1">Service Center</th>
              <th className="border px-2 py-1">Package(s)</th>
              <th className="border px-2 py-1">Status</th>
              <th className="border px-2 py-1">Total</th>
            </tr>
          </thead>
          <tbody>
            {history.map((b) => (
              <tr key={b.id}>
                <td className="border px-2 py-1">{b.scheduled_date}</td>
                <td className="border px-2 py-1">{b.license_plate || b.vehicle?.license_plate}</td>
                <td className="border px-2 py-1">{b.center?.name}</td>
                <td className="border px-2 py-1">{b.packages?.map((p) => p.name).join(", ")}</td>
                <td className="border px-2 py-1">{b.status}</td>
                <td className="border px-2 py-1">Rs. {b.total_price}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
