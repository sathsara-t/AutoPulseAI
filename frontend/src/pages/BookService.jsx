import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import api from "../api/client";
import ServiceMap from "../components/ServiceMap";
import { apiErrorMessage, bookingServiceNames, localISODate } from "../utils/booking";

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
    package_ids: params.get("package") ? [String(params.get("package"))] : [],
    center_id: "",
    scheduled_date: localISODate(),
    time_slot: "",
    notes: "",
  });
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  const selectedCenter = useMemo(
    () => centers.find((center) => String(center.id) === String(form.center_id)),
    [centers, form.center_id]
  );
  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => String(vehicle.id) === String(form.vehicle_id)),
    [vehicles, form.vehicle_id]
  );
  const selectedPackages = useMemo(
    () => packages.filter((pkg) => form.package_ids.includes(String(pkg.id))),
    [packages, form.package_ids]
  );
  const totalPrice = selectedPackages.reduce((sum, pkg) => sum + Number(pkg.base_price || 0), 0);
  const canConfirm = Boolean(
    form.vehicle_id && form.center_id && form.package_ids.length && form.scheduled_date && form.time_slot && !submitting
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
        }));
      })
      .catch(() => setLoadError("Could not load vehicles or service packages."))
      .finally(() => setReady(true));
    useBrowserLocation();
    loadNearby(COLOMBO, true);
  }, []);

  useEffect(() => {
    if (!confirmed) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setConfirmed(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [confirmed]);

  useEffect(() => {
    if (!form.center_id || !form.scheduled_date) return;
    api
      .get("/bookings/available-slots", {
        params: { center_id: form.center_id, date: form.scheduled_date },
      })
      .then(({ data }) => {
        setSlots(data);
        setForm((current) => ({
          ...current,
          time_slot: data.some((slot) => slot.time_slot === current.time_slot && slot.available) ? current.time_slot : "",
        }));
      })
      .catch(() => setSlots([]));
  }, [form.center_id, form.scheduled_date]);

  const togglePackage = (packageId) => {
    const id = String(packageId);
    setForm((current) => ({
      ...current,
      package_ids: current.package_ids.includes(id)
        ? current.package_ids.filter((item) => item !== id)
        : [...current.package_ids, id],
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!canConfirm) {
      setError("Select a vehicle, at least one service, a center, and a future time slot.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post("/bookings", {
        vehicle_id: Number(form.vehicle_id),
        package_ids: form.package_ids.map(Number),
        center_id: Number(form.center_id),
        scheduled_date: form.scheduled_date,
        time_slot: form.time_slot,
        notes: form.notes,
      });
      setConfirmed(data);
      setForm((current) => ({ ...current, time_slot: "", notes: "", package_ids: [] }));
      const slotRes = await api.get("/bookings/available-slots", {
        params: { center_id: form.center_id, date: form.scheduled_date },
      });
      setSlots(slotRes.data);
    } catch (err) {
      setError(apiErrorMessage(err, "Booking failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-amber">Book service</p>
        <h1 className="font-display text-4xl text-carbon">Nearby centers and live slots</h1>
      </div>

      {confirmed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/50 p-4"
          onClick={() => setConfirmed(null)}
        >
          <section
            className="card relative w-full max-w-lg border-live/40 bg-white p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-confirmed-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-4 top-4 rounded-lg p-1 text-mist hover:bg-slate-100 hover:text-carbon"
              type="button"
              aria-label="Close confirmation"
              onClick={() => setConfirmed(null)}
            >
              <X size={18} />
            </button>
            <p className="text-xs uppercase tracking-[0.22em] text-live">Booking confirmed</p>
            <h2 id="booking-confirmed-title" className="mt-2 font-display text-3xl text-carbon">
              Your service is booked
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Booking #{confirmed.id} is confirmed. A summary is saved on your dashboard.
            </p>
            <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
              <div>
                <dt className="text-mist">Vehicle</dt>
                <dd className="font-medium text-carbon">
                  {confirmed.vehicle?.make} {confirmed.vehicle?.model} · {confirmed.license_plate}
                </dd>
              </div>
              <div>
                <dt className="text-mist">Center</dt>
                <dd className="font-medium text-carbon">{confirmed.center?.name}</dd>
              </div>
              <div>
                <dt className="text-mist">When</dt>
                <dd className="font-medium text-carbon">
                  {confirmed.scheduled_date} · {confirmed.time_slot}
                </dd>
              </div>
              <div>
                <dt className="text-mist">Total</dt>
                <dd className="font-medium text-carbon">LKR {Number(confirmed.total_price).toLocaleString()}</dd>
              </div>
              <div className="md:col-span-2">
                <dt className="text-mist">Services</dt>
                <dd className="font-medium text-carbon">{bookingServiceNames(confirmed)}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link className="btn-primary" to="/dashboard">
                View booking summary
              </Link>
              <button className="btn-ghost" type="button" onClick={() => setConfirmed(null)}>
                Book another service
              </button>
            </div>
          </section>
        </div>
      )}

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
        <label className="block text-sm md:col-span-2">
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
          Date
          <input
            className="input mt-1"
            type="date"
            min={localISODate()}
            value={form.scheduled_date}
            onChange={(e) => setForm({ ...form, scheduled_date: e.target.value, time_slot: "" })}
            required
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
            <option value="">{slots.length ? "Select a time slot" : "No future slots for this date"}</option>
            {slots.map((slot) => (
              <option key={slot.time_slot} value={slot.time_slot} disabled={!slot.available}>
                {slot.time_slot} · {slot.remaining_capacity} left
              </option>
            ))}
          </select>
        </label>
        <fieldset className="md:col-span-2">
          <legend className="text-sm">Services</legend>
          <p className="mt-1 text-xs text-mist">Select one or more services for this visit.</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {packages.map((pkg) => {
              const checked = form.package_ids.includes(String(pkg.id));
              return (
                <label
                  key={pkg.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                    checked ? "border-amber bg-amber/10" : "border-line bg-white"
                  }`}
                >
                  <input
                    className="mt-1"
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePackage(pkg.id)}
                    disabled={!ready}
                  />
                  <span>
                    <span className="block font-medium text-carbon">{pkg.name}</span>
                    <span className="block text-xs text-mist">
                      LKR {Number(pkg.base_price).toLocaleString()} · {pkg.duration_mins} mins
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="rounded-xl border border-line bg-slate-50 p-3 text-sm md:col-span-2">
          <p className="text-mist">Estimated total</p>
          <p className="mt-1 font-semibold text-carbon">LKR {totalPrice.toLocaleString()}</p>
          <p className="mt-1 text-xs text-mist">
            {selectedPackages.length
              ? `${selectedPackages.length} service${selectedPackages.length === 1 ? "" : "s"} selected`
              : "Select at least one service"}
          </p>
        </div>
        <textarea
          className="input md:col-span-2"
          placeholder="Notes for the advisor"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        {selectedCenter && selectedVehicle && (
          <div className="rounded-xl border border-line p-4 text-sm md:col-span-2">
            <p className="font-semibold text-carbon">Booking summary</p>
            <p className="mt-2 text-mist">
              {selectedVehicle.make} {selectedVehicle.model} · {selectedVehicle.license_plate}
            </p>
            <p className="text-mist">{selectedCenter.name}</p>
            <p className="text-mist">
              {form.scheduled_date}
              {form.time_slot ? ` · ${form.time_slot}` : " · choose a time slot"}
            </p>
            <p className="text-mist">
              {selectedPackages.length ? selectedPackages.map((pkg) => pkg.name).join(", ") : "No services selected"}
            </p>
            <p className="mt-1 font-medium text-carbon">LKR {totalPrice.toLocaleString()}</p>
          </div>
        )}
        {error && <p className="text-sm text-rose-600 md:col-span-2">{error}</p>}
        {!canConfirm && (
          <p className="text-sm text-mist md:col-span-2">
            Confirm booking stays unavailable until a vehicle, at least one service, and a future time slot are selected.
          </p>
        )}
        <button className="btn-primary md:col-span-2" type="submit" disabled={!canConfirm}>
          {submitting ? "Confirming..." : "Confirm booking"}
        </button>
      </form>
    </div>
  );
}
