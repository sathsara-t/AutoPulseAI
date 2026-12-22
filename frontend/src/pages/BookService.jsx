import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/client";
import ServiceMap from "../components/ServiceMap";

const COLOMBO = { lat: 6.9271, lng: 79.8612 };

export default function BookService() {
  const [params] = useSearchParams();
  const [origin, setOrigin] = useState(COLOMBO);
  const [locationNote, setLocationNote] = useState("Using Colombo City Center until location is available.");
  const [centers, setCenters] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [packages, setPackages] = useState([]);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({
    vehicle_id: params.get("vehicle") || "",
    package_id: params.get("package") || "",
    center_id: "",
    scheduled_date: new Date().toISOString().slice(0, 10),
    time_slot: "",
    notes: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);

  const selectedCenter = useMemo(
    () => centers.find((center) => String(center.id) === String(form.center_id)),
    [centers, form.center_id]
  );

  const loadNearby = async (coords, selectNearest = false) => {
    const { data } = await api.get("/centers/nearby", { params: { lat: coords.lat, lng: coords.lng } });
    setCenters(data);
    if (data[0]) {
      setForm((current) => {
        if (selectNearest || !current.center_id) {
          return { ...current, center_id: String(data[0].id), time_slot: "" };
        }
        return current;
      });
    }
  };

  const useBrowserLocation = () => {
    if (!navigator.geolocation) {
      setLocationNote("Geolocation is unavailable. Using Colombo City Center.");
      setOrigin(COLOMBO);
      loadNearby(COLOMBO, true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = { lat: position.coords.latitude, lng: position.coords.longitude };
        setOrigin(coords);
        setLocationNote("Using your current GPS location.");
        loadNearby(coords, true);
      },
      () => {
        setLocationNote("Location permission denied. Use Colombo City Center.");
      }
    );
  };

  useEffect(() => {
    Promise.all([api.get("/vehicles"), api.get("/packages")])
      .then(([vehicleRes, packageRes]) => {
        setVehicles(vehicleRes.data);
        setPackages(packageRes.data);
        setForm((current) => ({
          ...current,
          vehicle_id: current.vehicle_id || String(vehicleRes.data[0]?.id || ""),
          package_id: current.package_id || String(packageRes.data[0]?.id || ""),
        }));
      })
      .catch(() => setLoadError("Could not load vehicles or service packages."))
      .finally(() => setReady(true));
    useBrowserLocation();
    loadNearby(COLOMBO, true);
  }, []);

  useEffect(() => {
    if (!form.center_id || !form.scheduled_date) return;
    api
      .get("/bookings/available-slots", {
        params: { center_id: form.center_id, date: form.scheduled_date },
      })
      .then(({ data }) => setSlots(data));
  }, [form.center_id, form.scheduled_date]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      const { data } = await api.post("/bookings", {
        ...form,
        vehicle_id: Number(form.vehicle_id),
        package_id: Number(form.package_id),
        center_id: Number(form.center_id),
      });
      setMessage(`Booked ${data.package?.name} on ${data.scheduled_date} at ${data.time_slot}.`);
      const slotRes = await api.get("/bookings/available-slots", {
        params: { center_id: form.center_id, date: form.scheduled_date },
      });
      setSlots(slotRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Booking failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-amber">Book service</p>
        <h1 className="font-display text-4xl text-carbon">Nearby centers and live slots</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" type="button" onClick={useBrowserLocation}>
          Use my location
        </button>
        <button
          className="btn-ghost"
          type="button"
          onClick={() => {
      setOrigin(COLOMBO);
      setLocationNote("Using Colombo City Center.");
      loadNearby(COLOMBO, true);
          }}
        >
          Use Colombo City Center
        </button>
        <p className="self-center text-sm text-mist">{locationNote}</p>
      </div>

      <ServiceMap
        origin={origin}
        centers={centers}
        selectedId={Number(form.center_id)}
        onSelect={(center) => setForm({ ...form, center_id: String(center.id), time_slot: "" })}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {centers.map((center) => (
          <button
            key={center.id}
            type="button"
            className={`card p-4 text-left ${String(center.id) === String(form.center_id) ? "border-amber" : ""}`}
            onClick={() => setForm({ ...form, center_id: String(center.id), time_slot: "" })}
          >
            <p className="font-semibold">{center.name}</p>
            <p className="text-sm text-mist">{center.address}</p>
            <p className="mt-2 text-sm">
              {center.distance_km} km · {center.available_slots_today} slots left today · ★ {center.rating}
            </p>
          </button>
        ))}
      </div>

      <form className="card grid gap-3 p-5 md:grid-cols-2" onSubmit={submit}>
        {loadError && <p className="text-sm text-rose-600 md:col-span-2">{loadError}</p>}
        {ready && vehicles.length === 0 && (
          <div className="rounded-xl border border-line bg-slate-50 p-4 md:col-span-2">
            <p className="font-semibold text-carbon">Add a vehicle before booking</p>
            <p className="mt-1 text-sm text-mist">
              Your garage is empty, so the vehicle list has nothing to show. Add a car in My Garage, then return here.
            </p>
            <Link className="btn-primary mt-3" to="/garage">
              Go to My Garage
            </Link>
          </div>
        )}
        <label className="block text-sm">
          Vehicle
          <select
            className="input mt-1"
            value={form.vehicle_id}
            onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}
            disabled={!ready || vehicles.length === 0}
            required
          >
            <option value="">
              {!ready ? "Loading vehicles..." : vehicles.length ? "Select a vehicle" : "No vehicles in your garage"}
            </option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.make} {vehicle.model} · {vehicle.license_plate}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Service package
          <select
            className="input mt-1"
            value={form.package_id}
            onChange={(e) => setForm({ ...form, package_id: e.target.value })}
            disabled={!ready || packages.length === 0}
            required
          >
            <option value="">
              {!ready ? "Loading packages..." : packages.length ? "Select a package" : "No packages available"}
            </option>
            {packages.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.name} · LKR {Number(pkg.base_price).toLocaleString()}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Date
          <input
            className="input mt-1"
            type="date"
            value={form.scheduled_date}
            onChange={(e) => setForm({ ...form, scheduled_date: e.target.value, time_slot: "" })}
          />
        </label>
        <label className="block text-sm">
          Time slot
          <select
            className="input mt-1"
            value={form.time_slot}
            onChange={(e) => setForm({ ...form, time_slot: e.target.value })}
            required
          >
            <option value="">Select a time slot</option>
            {slots.map((slot) => (
              <option key={slot.time_slot} value={slot.time_slot} disabled={!slot.available}>
                {slot.time_slot} · {slot.remaining_capacity} left
              </option>
            ))}
          </select>
        </label>
        <textarea
          className="input md:col-span-2"
          placeholder="Notes for the advisor"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        {selectedCenter && (
          <p className="text-sm text-mist md:col-span-2">
            Booking at {selectedCenter.name}. Full slots return HTTP 409 and stay disabled here.
          </p>
        )}
        {error && <p className="text-sm text-rose-600 md:col-span-2">{error}</p>}
        {message && <p className="text-sm text-live md:col-span-2">{message}</p>}
        <button className="btn-primary md:col-span-2" disabled={!form.vehicle_id || !form.package_id || !form.time_slot}>
          Confirm booking
        </button>
      </form>
    </div>
  );
}
