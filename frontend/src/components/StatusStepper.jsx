const STEPS = [
  { key: "booked", label: "Booked" },
  { key: "checked_in", label: "Checked in" },
  { key: "in_progress", label: "In bay" },
  { key: "quality_check", label: "Quality" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Done" },
];

export default function StatusStepper({ status }) {
  if (status === "cancelled") {
    return <p className="text-sm text-rose-600">This booking was cancelled.</p>;
  }
  const current = Math.max(
    0,
    STEPS.findIndex((step) => step.key === status)
  );
  const progress = STEPS.length === 1 ? 0 : (current / (STEPS.length - 1)) * 100;

  return (
    <div className="w-full">
      <div className="relative mb-4 h-2 rounded-full bg-slate-200">
        <div
          className="tracker-line absolute inset-y-0 left-0 rounded-full bg-live"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ol className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.key} className="text-center">
              <div
                className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                  done || active ? "bg-live text-white" : "bg-slate-200 text-slate-500"
                } ${active ? "ring-4 ring-emerald-100" : ""}`}
              >
                {index + 1}
              </div>
              <p className={`text-xs ${done || active ? "font-semibold text-carbon" : "text-mist"}`}>
                {step.label}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
