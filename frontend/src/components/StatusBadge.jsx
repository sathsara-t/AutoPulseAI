import { formatLabel } from "../utils/labels";

export const STATUS_STYLES = {
  booked: "bg-amber/15 text-amber-700 dark:text-amber-400",
  checked_in: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  in_progress: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200",
  quality_check: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
  ready: "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  cancelled: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_STYLES[status] || "bg-track text-mist"}`}>
      {formatLabel(status)}
    </span>
  );
}
