import { formatLabel } from "../utils/labels";

const STATUS_STYLES = {
  booked: "bg-amber/15 text-amber-700",
  checked_in: "bg-sky-100 text-sky-800",
  in_progress: "bg-indigo-100 text-indigo-800",
  quality_check: "bg-violet-100 text-violet-800",
  ready: "bg-teal-100 text-teal-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_STYLES[status] || "bg-slate-100 text-slate-700"}`}>
      {formatLabel(status)}
    </span>
  );
}
