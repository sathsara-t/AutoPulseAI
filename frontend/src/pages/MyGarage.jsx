import { useEffect, useRef, useState } from "react";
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
  const formRef = useRef(null);
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [mileageVehicle, setMileageVehicle] = useState(null);
  const [mileage, setMileage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [mileageError, setMileageError] = useState("");
  const [addedVehicle, setAddedVehicle] = useState(null);
  const [deleteVehicle, setDeleteVehicle] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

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

  useEffect(() => {
    if (!deleteVehicle) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !deleting) {
        setDeleteVehicle(null);
        setDeleteError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteVehicle, deleting]);

  const cancelEdit = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteVehicle(null);
    setDeleteError("");
  };

  const confirmDelete = async () => {
    if (!deleteVehicle || deleting) return;
    setDeleteError("");
    setDeleting(true);
    const target = deleteVehicle;
    try {
      await api.delete(`/vehicles/${target.id}`);
      setVehicles((current) => current.filter((item) => item.id !== target.id));
      if (editing?.id === target.id) {
        setEditing(null);
        setForm(emptyForm);
      }
      setDeleteVehicle(null);
      setError("");
      setSuccess(`Deleted ${target.make} ${target.model} (${target.license_plate}).`);
      load().catch(() => {});
    } catch (err) {
      setDeleteError(apiErrorMessage(err, "Could not delete vehicle"));
    } finally {
      setDeleting(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");
    setSuccess("");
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
    setSaving(true);
    try {
      if (editing) {
        const { data } = await api.put(`/vehicles/${editing.id}`, payload);
        setVehicles((current) => current.map((item) => (item.id === data.id ? data : item)));
        setForm(emptyForm);
        setEditing(null);
        setSuccess(`Vehicle updated successfully (${data.make} ${data.model} · ${data.license_plate}).`);
      } else {
        const { data } = await api.post("/vehicles", payload);
        setAddedVehicle(data);
        setForm(emptyForm);
        setEditing(null);
      }
      load().catch(() => {});
    } catch (err) {
      setError(apiErrorMessage(err, editing ? "Could not update vehicle" : "Could not save vehicle"));
    } finally {
      setSaving(false);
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
      {error && (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="text-sm text-emerald-600 dark:text-emerald-400" role="status">
          {success}
        </p>
      )}

      <form
        ref={formRef}
        className={`card grid scroll-mt-40 gap-3 p-5 md:scroll-mt-24 md:grid-cols-3 ${editing ? "border-amber" : ""}`}
        onSubmit={save}
        noValidate
      >
        {editing && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 md:col-span-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-amber">Editing vehicle</p>
              <p className="text-sm font-medium text-fg">
                {editing.make} {editing.model} · {editing.license_plate}
              </p>
            </div>
            <button type="button" className="btn-ghost" onClick={cancelEdit} disabled={saving}>
              Cancel
            </button>
          </div>
        )}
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
        <button className="btn-primary md:col-span-3" disabled={saving}>
          {saving ? "Saving..." : editing ? "Save changes" : "Add vehicle"}
        </button>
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
              setError("");
              setSuccess("");
              setEditing(item);
              setForm({
                make: item.make || "",
                model: item.model || "",
                year: item.year ?? "",
                license_plate: item.license_plate || "",
                current_mileage_km: item.current_mileage_km ?? "",
                driving_habit: item.driving_habit || "mixed",
                last_service_date: item.last_service_date || "",
                last_service_mileage_km: item.last_service_mileage_km ?? "",
                service_history_notes: item.service_history_notes || "",
              });
              requestAnimationFrame(() => {
                formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              });
            }}
            onDelete={(item) => {
              setDeleteError("");
              setDeleteVehicle(item);
            }}
          />
        ))}
      </div>

      {deleteVehicle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/50 p-4"
          onClick={closeDeleteModal}
        >
          <section
            className="card relative w-full max-w-md bg-panel p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-vehicle-title"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-xs uppercase tracking-[0.22em] text-rose-600">Confirm delete</p>
            <h2 id="delete-vehicle-title" className="mt-2 font-display text-3xl text-fg">
              Delete vehicle?
            </h2>
            <p className="mt-2 text-sm text-mist">
              Are you sure you want to delete{" "}
              <span className="font-medium text-fg">
                {deleteVehicle.make} {deleteVehicle.model} · {deleteVehicle.license_plate}
              </span>
              ? This action cannot be undone.
            </p>
            {deleteError && (
              <p className="mt-3 text-sm text-rose-600" role="alert">
                {deleteError}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button className="btn-ghost" type="button" onClick={closeDeleteModal} disabled={deleting}>
                Cancel
              </button>
              <button
                className="btn bg-rose-600 text-white hover:bg-rose-700"
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}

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
