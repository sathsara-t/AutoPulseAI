import { Link } from "react-router-dom";

export default function Logo({ to = "/", light = false, compact = false }) {
  const title = light ? "text-white" : "text-carbon";
  const subtitle = light ? "text-slate-400" : "text-mist";

  return (
    <Link to={to} className="inline-flex items-center gap-3">
      <svg viewBox="0 0 64 64" className={compact ? "h-9 w-9" : "h-11 w-11"} aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? "#F59E0B" : "#0F172A"} />
        <path
          d="M12 36h8l4-12 6 20 5-14 4 6h13"
          stroke={light ? "#0F172A" : "#F59E0B"}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="46" cy="36" r="3.5" fill="#10B981" />
      </svg>
      <span>
        <span className={`block font-display leading-none ${compact ? "text-xl" : "text-2xl"} ${title}`}>
          AutoPulse <span className="text-amber">AI</span>
        </span>
        {!compact && <span className={`mt-1 block text-xs ${subtitle}`}>Smart car service booking</span>}
      </span>
    </Link>
  );
}
