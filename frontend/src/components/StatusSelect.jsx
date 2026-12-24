import { ChevronDown } from "lucide-react";
import { formatLabel } from "../utils/labels";
import { STATUS_STYLES } from "./StatusBadge";

export default function StatusSelect({ value, onChange, statuses, includeAll = false, className = "" }) {
  const tone = value ? STATUS_STYLES[value] || "bg-track text-fg" : "bg-panel text-fg border border-line";

  return (
    <label className={`relative inline-flex min-w-[9.5rem] ${className}`}>
      <select
        className={`w-full appearance-none rounded-full py-1.5 pl-3 pr-8 text-xs font-semibold outline-none transition focus:ring-2 focus:ring-amber/40 ${tone}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {includeAll && <option value="">All statuses</option>}
        {statuses.map((status) => (
          <option key={status} value={status}>
            {formatLabel(status)}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-70"
        aria-hidden="true"
      />
    </label>
  );
}
