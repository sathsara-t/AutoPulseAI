import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/client";
import AICard from "../components/AICard";

export default function AIAdvisor() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [vehicleId, setVehicleId] = useState(params.get("vehicle") || "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/vehicles").then(({ data }) => {
      setVehicles(data);
      if (!vehicleId && data[0]) setVehicleId(String(data[0].id));
    });
  }, []);

  const run = async () => {
    if (!vehicleId) {
      setError("Please fill in vehicle.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post(`/ai/recommend/${vehicleId}`);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Recommendation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-amber">Hybrid AI advisor</p>
        <h1 className="font-display text-4xl text-fg">Predict the next service</h1>
      </div>
      <div className="card flex flex-wrap items-end gap-3 p-5">
        <label className="min-w-64 flex-1 text-sm">
          Vehicle
          <select className="input mt-1" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required>
            <option value="">Select a vehicle</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.make} {vehicle.model} · {vehicle.license_plate}
              </option>
            ))}
          </select>
        </label>
        <button className="btn-primary" onClick={run} disabled={loading}>
          {loading ? "Analyzing..." : "Get recommendation"}
        </button>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <AICard
        result={result}
        onBook={(pkg) => navigate(`/book?vehicle=${vehicleId}&package=${pkg.id}`)}
      />
    </div>
  );
}
