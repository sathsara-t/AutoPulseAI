import { Gauge, MapPinned, Pencil, Trash2 } from "lucide-react";

export default function CarCard({ vehicle, onEdit, onMileage, onDelete, onAnalyze }) {
  return (
    <article className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber">{vehicle.license_plate}</p>
          <h3 className="mt-1 font-display text-2xl text-fg">
            {vehicle.make} {vehicle.model}
          </h3>
          <p className="text-sm text-mist">
            {vehicle.year} · {vehicle.driving_habit} driving
          </p>
        </div>
        <span className="badge bg-amber/15 text-amber-700 dark:text-amber-400">{vehicle.current_mileage_km.toLocaleString()} km</span>
      </div>
      <p className="mt-4 min-h-12 text-sm text-mist">
        {vehicle.service_history_notes || "No service notes yet."}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => onAnalyze?.(vehicle)}>
          <Gauge size={16} /> AI check
        </button>
        <button className="btn-ghost" onClick={() => onMileage?.(vehicle)}>
          Update km
        </button>
        <button className="btn-ghost" onClick={() => onEdit?.(vehicle)}>
          <Pencil size={16} /> Edit
        </button>
        <button className="btn-ghost" onClick={() => onDelete?.(vehicle)}>
          <Trash2 size={16} /> Delete
        </button>
        <span className="ml-auto hidden items-center gap-1 text-xs text-mist md:inline-flex">
          <MapPinned size={14} /> Last service {vehicle.last_service_date || "n/a"}
        </span>
      </div>
    </article>
  );
}
