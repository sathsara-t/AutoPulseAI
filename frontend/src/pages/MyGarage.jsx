import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import api from "../api/client";
import CarCard from "../components/CarCard";
import SearchSelect from "../components/SearchSelect";
import { VEHICLE_MAKES, modelsForMake } from "../data/vehicleCatalog";
import { apiErrorMessage, localISODate } from "../utils/booking";
import {
  MIN_VEHICLE_YEAR,
  PLATE_MAX_LENGTH,
  canonicalSriLankanPlate,
  currentVehicleYear,
  missingFieldMessage,
  vehicleFormError,
} from "../utils/forms";

const emptyForm = {
  make: "",
  model: "",
  year: "",
  license_plate: "",
  current_mileage_km: "",
  driving_habit: "mixed",
  last_service_date: "",
  last_service_mileage_km: "",
  service_history_notes: "",
};

export default function MyGarage() {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [mileageVehicle, setMileageVehicle] = useState(null);
  const [mileage, setMileage] = useState("");
  const [error, setError] = useState("");
  const [mileageError, setMileageError] = useState("");
  const [addedVehicle, setAddedVehicle] = useState(null);

  const load = async () => {
    const { data } = await api.get("/vehicles");
    setVehicles(data);
  };

  useEffect(() => {
    load().catch(() => setError("Could not load vehicles"));
  }, []);

  useEffect(() => {
    if (!addedVehicle) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setAddedVehicle(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [addedVehicle]);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    const problem = vehicleFormError(form);
    if (problem) {
      setError(problem);
      return;
    }
    const payload = {
      ...form,
      year: Number(form.year),
      license_plate: canonicalSriLankanPlate(form.license_plate),
      current_mileage_km: Number(form.current_mileage_km),
      last_service_mileage_km: form.last_service_mileage_km === "" ? null : Number(form.last_service_mileage_km),
      last_service_date: form.last_service_date || null,
    };
    try {
      if (editing) {
        await api.put(`/vehicles/${editing.id}`, payload);
      } else {
        const { data } = await api.post("/vehicles", payload);
        setAddedVehicle(data);
      }
      setForm(emptyForm);
      setEditing(null);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not save vehicle"));
    }
  };

  const updateMileage = async (event) => {
    event.preventDefault();
    setMileageError("");
    const missing = missingFieldMessage([{ label: "current mileage", value: mileage }]);
    if (missing) {
      setMileageError(missing);
      return;
    }
    if (!/^\d+$/.test(String(mileage).trim())) {
      setMileageError("Current mileage must be a whole number of kilometres, 0 or more.");
      return;
    }
    try {
      await api.patch(`/vehicles/${mileageVehicle.id}/mileage`, {
        current_mileage_km: Number(mileage),
      });
      setMileageVehicle(null);
      await load();
    } catch (err) {
      setMileageError(apiErrorMessage(err, "Could not update mileage"));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-amber">My Vehicles</p>
        <h1 className="font-display text-4xl text-fg">Manage your vehicles</h1>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}

      <form className="card grid gap-3 p-5 md:grid-cols-3" onSubmit={save} noValidate>
        <SearchSelect
          placeholder="Make (e.g. Toyota)"
          value={form.make}
          options={VEHICLE_MAKES}
          required
          emptyText="No matching make. You can still type it."
          onChange={(make) =>
            setForm((current) => ({
              ...current,
              make,
              model: current.make === make ? current.model : "",
            }))
          }
        />
        <SearchSelect
          placeholder={form.make ? "Model (e.g. Aqua)" : "Select a make first"}
          value={form.model}
          options={modelsForMake(form.make)}
          required
          disabled={!form.make}
          emptyText="No matching model. You can still type it."
          onChange={(model) => setForm((current) => ({ ...current, model }))}
        />
        <input
          className="input uppercase"
          placeholder="License plate (e.g. WP CAB-1234)"
          value={form.license_plate}
          maxLength={PLATE_MAX_LENGTH}
          onChange={(e) => setForm({ ...form, license_plate: e.target.value.toUpperCase() })}
          required
        />
        <input
          className="input"
          type="number"
          min={MIN_VEHICLE_YEAR}
          max={currentVehicleYear()}
          step="1"
          placeholder={`Year (e.g. ${currentVehicleYear()})`}
          value={form.year}
          onChange={(e) => setForm({ ...form, year: e.target.value })}
          required
        />
        <input
          className="input"
          type="number"
          min="0"
          placeholder="Current km (e.g. 45000)"
          value={form.current_mileage_km}
          onChange={(e) => setForm({ ...form, current_mileage_km: e.target.value })}
          required
        />
        <select
          className="input"
          value={form.driving_habit}
          onChange={(e) => setForm({ ...form, driving_habit: e.target.value })}
          required
        >
          <option value="city">City</option>
          <option value="highway">Highway</option>
          <option value="mixed">Mixed</option>
        </select>
        <label className="block text-sm">
          Last service date
          <input
            className="input mt-1"
            type="date"
            max={localISODate()}
            value={form.last_service_date}
            onChange={(e) => setForm({ ...form, last_service_date: e.target.value })}
          />
        </label>
        <input
          className="input"
          type="number"
          min="0"
          step="1"
          placeholder="Last service km"
          value={form.last_service_mileage_km}
          onChange={(e) => setForm({ ...form, last_service_mileage_km: e.target.value })}
        />
        <input
          className="input md:col-span-3"
          placeholder="Service history notes"
          value={form.service_history_notes}
          onChange={(e) => setForm({ ...form, service_history_notes: e.target.value })}
        />
        <button className="btn-primary md:col-span-3">{editing ? "Save changes" : "Add vehicle"}</button>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        {vehicles.map((vehicle) => (
          <CarCard
            key={vehicle.id}
            vehicle={vehicle}
            onAnalyze={(item) => navigate(`/ai?vehicle=${item.id}`)}
            onMileage={(item) => {
              setMileageVehicle(item);
              setMileage(String(item.current_mileage_km));
              setMileageError("");
            }}
            onEdit={(item) => {
              setEditing(item);
              setForm({
                ...item,
                last_service_date: item.last_service_date || "",
                last_service_mileage_km: item.last_service_mileage_km ?? "",
                service_history_notes: item.service_history_notes || "",
              });
            }}
            onDelete={async (item) => {
              try {
                await api.delete(`/vehicles/${item.id}`);
                await load();
              } catch (err) {
                setError(apiErrorMessage(err, "Could not delete vehicle"));
              }
            }}
          />
        ))}
      </div>

      {addedVehicle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/50 p-4"
          onClick={() => setAddedVehicle(null)}
        >
          <section
            className="card relative w-full max-w-md border-live/40 bg-panel p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vehicle-added-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-4 top-4 rounded-lg p-1 text-mist hover:bg-track hover:text-fg"
              type="button"
              aria-label="Close confirmation"
              onClick={() => setAddedVehicle(null)}
            >
              <X size={18} />
            </button>
            <p className="text-xs uppercase tracking-[0.22em] text-live">Vehicle added</p>
            <h2 id="vehicle-added-title" className="mt-2 font-display text-3xl text-fg">
              Vehicle added successfully
            </h2>
            <p className="mt-2 text-sm text-mist">
              {addedVehicle.make} {addedVehicle.model} · {addedVehicle.license_plate} is now saved in My Vehicles.
            </p>
            <button className="btn-primary mt-5" type="button" onClick={() => setAddedVehicle(null)}>
              Done
            </button>
          </section>
        </div>
      )}

      {mileageVehicle && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <form className="card w-full max-w-md p-6" onSubmit={updateMileage} noValidate>
            <h2 className="font-display text-2xl">Update mileage</h2>
            <p className="mt-1 text-sm text-mist">
              Saving a new reading runs a fresh predictive maintenance check.
            </p>
            <input
              className="input mt-4"
              type="number"
              min="0"
              placeholder="Current km (e.g. 45000)"
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              required
            />
            {mileageError && <p className="mt-2 text-sm text-rose-600">{mileageError}</p>}
            <div className="mt-4 flex gap-2">
              <button className="btn-primary">Save and check</button>
              <button type="button" className="btn-ghost" onClick={() => setMileageVehicle(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
