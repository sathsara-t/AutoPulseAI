import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import api from "../api/client";
import ServiceMap from "../components/ServiceMap";
import { apiErrorMessage, bookingServiceNames, localISODate } from "../utils/booking";
import { missingFieldMessage } from "../utils/forms";

const COLOMBO = { lat: 6.9271, lng: 79.8612 };
const DUPLICATE_BOOKING_ERROR =
  "This vehicle already has a booking at this service center for the selected date and time slot.";
const FULL_SLOT_ERROR = "Selected time slot is fully booked. Please choose another time slot.";

export default function BookService() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const editId = params.get("edit");
  const [origin, setOrigin] = useState(COLOMBO);
  const [locationNote, setLocationNote] = useState("Using Colombo City Center until location is available.");
  const [centers, setCenters] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [packages, setPackages] = useState([]);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [centersError, setCentersError] = useState("");
  const [existingBookings, setExistingBookings] = useState([]);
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
  const [editing, setEditing] = useState(null);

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
  const selectedSlot = useMemo(
    () => slots.find((slot) => slot.time_slot === form.time_slot),
    [slots, form.time_slot]
  );
  const allSlotsFull = useMemo(
    () => slots.length > 0 && slots.every((slot) => !slot.available || slot.remaining_capacity <= 0),
    [slots]
  );
  const isSlotFull = Boolean(
    form.time_slot && selectedSlot && (!selectedSlot.available || selectedSlot.remaining_capacity <= 0)
  );
  const duplicateSlotSet = useMemo(() => {
    const booked = new Set();
    if (!form.vehicle_id || !form.center_id || !form.scheduled_date) return booked;
    for (const booking of existingBookings) {
      if (
        booking.status !== "cancelled" &&
        String(booking.vehicle_id) === String(form.vehicle_id) &&
        String(booking.center_id) === String(form.center_id) &&
        booking.scheduled_date === form.scheduled_date
      ) {
        booked.add(booking.time_slot);
      }
    }
    return booked;
  }, [existingBookings, form.vehicle_id, form.center_id, form.scheduled_date]);
  const isDuplicateBooking = Boolean(form.time_slot && duplicateSlotSet.has(form.time_slot));
  const totalPrice = selectedPackages.reduce((sum, pkg) => sum + Number(pkg.base_price || 0), 0);

  const refreshBookings = async () => {
    try {
      const { data } = await api.get("/bookings");
      setExistingBookings(data);
    } catch {
      // Keep backend validation as authoritative fallback if bookings cannot be loaded.
    }
  };

  const refreshSlots = async (centerId, scheduledDate) => {
    if (!centerId || !scheduledDate) return [];
    const { data } = await api.get("/bookings/available-slots", {
      params: { center_id: centerId, date: scheduledDate },
    });
    setSlots(data);
    return data;
  };
  const loadNearby = async (coords, selectNearest = false) => {
    try {
      const { data } = await api.get("/centers/nearby", { params: { lat: coords.lat, lng: coords.lng } });
      setCenters(data);
      setCentersError("");
      if (data[0]) {
        setForm((current) => {
          if (editId && !selectNearest) return current;
          if (selectNearest || !current.center_id) {
            return { ...current, center_id: String(data[0].id), time_slot: "" };
          }
          return current;
        });
      }
    } catch {
      setCenters([]);
      setCentersError("Could not load service centers. Please check the server connection and try again.");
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
    if (editId) {
      loadNearby(COLOMBO, false);
      api
        .get(`/bookings/${editId}`)
        .then(({ data }) => {
          if (data.status !== "booked") {
            setError("This booking can no longer be edited.");
            return;
          }
          setEditing(data);
          setForm({
            vehicle_id: String(data.vehicle_id),
            package_ids: (data.package_ids?.length ? data.package_ids : [data.package_id])
              .filter(Boolean)
              .map(String),
            center_id: String(data.center_id),
            scheduled_date: data.scheduled_date,
            time_slot: data.time_slot,
            notes: data.notes || "",
          });
        })
        .catch((err) => setError(apiErrorMessage(err, "Could not load this booking")));
      return;
    }
    useBrowserLocation();
    loadNearby(COLOMBO, true);
    refreshBookings();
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
    if (!form.center_id || !form.scheduled_date) return undefined;
    let active = true;
    setSlotsLoading(true);
    setSlotsError("");
    setSlots([]);
    api
      .get("/bookings/available-slots", {
        params: {
          center_id: form.center_id,
          date: form.scheduled_date,
          ...(editId ? { exclude_booking_id: editId } : {}),
        },
      })
      .then(({ data }) => {
        if (!active) return;
        setSlots(data);
        setForm((current) => ({
          ...current,
          time_slot: data.some(
            (slot) => slot.time_slot === current.time_slot && slot.available && slot.remaining_capacity > 0
          )
            ? current.time_slot
            : "",
        }));
      })
      .catch(() => {
        if (!active) return;
        setSlots([]);
        setSlotsError("Could not load time slots. Please try again.");
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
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
    const missing = missingFieldMessage([
      { label: "vehicle", value: form.vehicle_id },
      { label: "at least one service", value: form.package_ids },
      { label: "service center", value: form.center_id },
      { label: "date", value: form.scheduled_date },
      { label: "time slot", value: form.time_slot },
    ]);
    if (missing) {
      setError(missing);
      return;
    }
    if (slotsLoading) {
      setError("Please wait while available time slots finish loading.");
      return;
    }
    if (isDuplicateBooking) {
      setError(DUPLICATE_BOOKING_ERROR);
      return;
    }
    if (!selectedSlot || !selectedSlot.available || selectedSlot.remaining_capacity <= 0) {
      setError(FULL_SLOT_ERROR);
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        vehicle_id: Number(form.vehicle_id),
        package_ids: form.package_ids.map(Number),
        center_id: Number(form.center_id),
        scheduled_date: form.scheduled_date,
        time_slot: form.time_slot,
        notes: form.notes,
      };
      const { data } = editId ? await api.put(`/bookings/${editId}`, payload) : await api.post("/bookings", payload);
      setConfirmed(data);
      setForm((current) => ({ ...current, time_slot: "", notes: "", package_ids: [] }));
      await Promise.allSettled([
        refreshSlots(form.center_id, form.scheduled_date),
        refreshBookings(),
        loadNearby(origin),
      ]);
    } catch (err) {
      setError(apiErrorMessage(err, "Booking failed"));
      if (err?.response?.status === 409) {
        Promise.allSettled([
          refreshSlots(form.center_id, form.scheduled_date),
          refreshBookings(),
          loadNearby(origin),
        ]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-amber">{editId ? "Edit booking" : "Book service"}</p>
        <h1 className="font-display text-4xl text-fg">
          {editId ? "Update your booking" : "Nearby centers and live slots"}
        </h1>
      </div>

      {confirmed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/50 p-4"
          onClick={() => setConfirmed(null)}
        >
          <section
            className="card relative w-full max-w-lg border-live/40 bg-panel p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-confirmed-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-4 top-4 rounded-lg p-1 text-mist hover:bg-track hover:text-fg"
              type="button"
              aria-label="Close confirmation"
              onClick={() => setConfirmed(null)}
            >
              <X size={18} />
            </button>
            <p className="text-xs uppercase tracking-[0.22em] text-live">
              {editId ? "Booking updated" : "Booking confirmed"}
            </p>
            <h2 id="booking-confirmed-title" className="mt-2 font-display text-3xl text-fg">
              {editId ? "Your changes are saved" : "Your service is booked"}
            </h2>
            <p className="mt-2 text-sm text-mist">
              {editId
                ? `Booking #${confirmed.id} has been updated.`
                : `Booking #${confirmed.id} is confirmed. A summary is saved on your dashboard.`}
            </p>
            <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
              <div>
                <dt className="text-mist">Vehicle</dt>
                <dd className="font-medium text-fg">
                  {confirmed.vehicle?.make} {confirmed.vehicle?.model} · {confirmed.license_plate}
                </dd>
              </div>
              <div>
                <dt className="text-mist">Center</dt>
                <dd className="font-medium text-fg">{confirmed.center?.name}</dd>
              </div>
              <div>
                <dt className="text-mist">When</dt>
                <dd className="font-medium text-fg">
                  {confirmed.scheduled_date} · {confirmed.time_slot}
                </dd>
              </div>
              <div>
                <dt className="text-mist">Total</dt>
                <dd className="font-medium text-fg">LKR {Number(confirmed.total_price).toLocaleString()}</dd>
              </div>
              <div className="md:col-span-2">
                <dt className="text-mist">Services</dt>
                <dd className="font-medium text-fg">{bookingServiceNames(confirmed)}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link className="btn-primary" to="/dashboard">
                View booking summary
              </Link>
              <button
                className="btn-ghost"
                type="button"
                onClick={() => {
                  setConfirmed(null);
                  setEditing(null);
                  setError("");
                  setForm({
                    vehicle_id: vehicles[0] ? String(vehicles[0].id) : "",
                    package_ids: [],
                    center_id: "",
                    scheduled_date: localISODate(),
                    time_slot: "",
                    notes: "",
                  });
                  if (editId) navigate("/book");
                }}
              >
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
        onSelect={(center) => {
          setError("");
          setForm({ ...form, center_id: String(center.id), time_slot: "" });
        }}
      />

      {centersError && <p className="text-sm text-rose-600" role="alert">{centersError}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {centers.map((center) => (
          <button
            key={center.id}
            type="button"
            className={`card p-4 text-left ${String(center.id) === String(form.center_id) ? "border-amber" : ""}`}
            onClick={() => {
              setError("");
              setForm({ ...form, center_id: String(center.id), time_slot: "" });
            }}
          >
            <p className="font-semibold">{center.name}</p>
            <p className="text-sm text-mist">{center.address}</p>
            <p className="mt-2 text-sm">
              {center.distance_km} km · {center.available_slots_today} slots left today · ★ {center.rating}
            </p>
          </button>
        ))}
      </div>

      <form className="card grid gap-3 p-5 md:grid-cols-2" onSubmit={submit} noValidate>
        {loadError && <p className="text-sm text-rose-600 md:col-span-2">{loadError}</p>}
        {ready && vehicles.length === 0 && (
          <div className="rounded-xl border border-line bg-canvas p-4 md:col-span-2">
            <p className="font-semibold text-fg">Add a vehicle before booking</p>
            <p className="mt-1 text-sm text-mist">
              Your vehicle list is empty. Add a car in My Vehicles, then return here.
            </p>
            <Link className="btn-primary mt-3" to="/garage">
              Go to My Vehicles
            </Link>
          </div>
        )}
        <label className="block text-sm md:col-span-2">
          Vehicle
          <select
            className="input mt-1"
            value={form.vehicle_id}
            onChange={(e) => {
              setError("");
              setForm({ ...form, vehicle_id: e.target.value });
            }}
            disabled={!ready || vehicles.length === 0}
            required
          >
            <option value="">
              {!ready ? "Loading vehicles..." : vehicles.length ? "Select a vehicle" : "No vehicles saved yet"}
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
            onChange={(e) => {
              setError("");
              setForm({ ...form, scheduled_date: e.target.value, time_slot: "" });
            }}
            required
          />
        </label>
        <label className="block text-sm">
          Time slot
          <select
            className="input mt-1"
            value={form.time_slot}
            onChange={(e) => {
              setError("");
              setForm({ ...form, time_slot: e.target.value });
            }}
            disabled={slotsLoading}
            required
          >
            <option value="">
              {slotsLoading
                ? "Loading slots..."
                : slotsError
                  ? "Could not load slots"
                  : !slots.length
                    ? "No future slots for this date"
                    : allSlotsFull
                      ? "All time slots are full for this date"
                      : "Select a time slot"}
            </option>
            {slots.map((slot) => {
              const full = !slot.available || slot.remaining_capacity <= 0;
              const alreadyBooked = duplicateSlotSet.has(slot.time_slot);
              return (
                <option key={slot.time_slot} value={slot.time_slot} disabled={full}>
                  {slot.time_slot} · {full ? "Full (0 left)" : `${slot.remaining_capacity} left`}
                  {alreadyBooked ? " · Already booked" : ""}
                </option>
              );
            })}
          </select>
          {slotsError && <p className="mt-1 text-xs text-rose-600" role="alert">{slotsError}</p>}
          {!slotsLoading && allSlotsFull && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              All time slots are full for this date. Please choose another date or service center.
            </p>
          )}
          {!slotsLoading && !allSlotsFull && isSlotFull && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {FULL_SLOT_ERROR}
            </p>
          )}
          {!slotsLoading && isDuplicateBooking && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {DUPLICATE_BOOKING_ERROR}
            </p>
          )}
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
                    checked ? "border-amber bg-amber/10" : "border-line bg-panel"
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
                    <span className="block font-medium text-fg">{pkg.name}</span>
                    <span className="block text-xs text-mist">
                      LKR {Number(pkg.base_price).toLocaleString()} · {pkg.duration_mins} mins
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="rounded-xl border border-line bg-canvas p-3 text-sm md:col-span-2">
          <p className="text-mist">Estimated total</p>
          <p className="mt-1 font-semibold text-fg">LKR {totalPrice.toLocaleString()}</p>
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
            <p className="font-semibold text-fg">Booking summary</p>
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
            <p className="mt-1 font-medium text-fg">LKR {totalPrice.toLocaleString()}</p>
          </div>
        )}
        {error && <p className="text-sm text-rose-600 md:col-span-2">{error}</p>}
        <button className="btn-primary md:col-span-2" type="submit" disabled={submitting || (Boolean(editId) && !editing)}>
          {submitting ? "Saving..." : editId ? "Save changes" : "Confirm booking"}
        </button>
      </form>
    </div>
  );
}
