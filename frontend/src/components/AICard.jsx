import { ChevronDown, Sparkles } from "lucide-react";
import { useState } from "react";
import { formatLabel } from "../utils/labels";

const URGENCY = {
  low: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200",
  medium: "bg-amber-50 text-amber-700 dark:bg-amber/20 dark:text-amber-200",
  high: "bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200",
};

export default function AICard({ result, onBook }) {
  const [open, setOpen] = useState(false);
  if (!result) return null;
  const confidence = Math.round((result.confidence_score || 0) * 100);

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-amber">
          <Sparkles size={18} />
          <span className="text-sm font-semibold uppercase tracking-[0.18em]">AI recommendation</span>
        </div>
        <span className={`badge ${URGENCY[result.predicted_urgency] || URGENCY.medium}`}>
          {result.predicted_urgency} urgency
        </span>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-mist">
          <span>ML confidence</span>
          <span>{confidence}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-track">
          <div className="h-2.5 rounded-full bg-amber transition-all" style={{ width: `${confidence}%` }} />
        </div>
      </div>

      <p className="mt-4 text-base leading-7 text-fg">{result.explanation_text}</p>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {(result.recommended_packages || []).map((pkg) => (
          <div key={pkg.id} className="rounded-xl border border-line bg-canvas p-4">
            <p className="text-xs uppercase tracking-wide text-amber">{pkg.category}</p>
            <h4 className="mt-1 font-semibold text-fg">{pkg.name}</h4>
            <p className="mt-2 text-sm text-mist">{pkg.description}</p>
            <p className="mt-3 text-sm font-medium">LKR {Number(pkg.base_price).toLocaleString()}</p>
            <button className="btn-primary mt-4 w-full" onClick={() => onBook?.(pkg, result)}>
              Book Recommended Package
            </button>
          </div>
        ))}
      </div>

      {(result.predictive_alerts || []).length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-fg">Predictive alerts</h4>
          <ul className="mt-3 space-y-2">
            {result.predictive_alerts.map((alert, index) => (
              <li key={`${alert.item}-${index}`} className="rounded-xl border border-amber/30 bg-amber/10 px-3 py-2 text-sm text-fg">
                {alert.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        className="btn-ghost mt-6 w-full justify-between"
        onClick={() => setOpen((value) => !value)}
      >
        How AI Decided
        <ChevronDown size={16} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-3 rounded-xl border border-line bg-canvas p-4 text-sm text-fg">
          <p>
            Engine used: <span className="font-semibold">{formatLabel(result.engine_used)}</span>
          </p>
          <p className="mt-2 font-semibold">Input factors</p>
          <ul className="mt-2 grid gap-1 md:grid-cols-2">
            {Object.entries(result.input_factors || {}).map(([key, value]) => (
              <li key={key}>
                <span className="text-mist">{formatLabel(key)}:</span> {String(value ?? "n/a")}
              </li>
            ))}
          </ul>
          {result.feature_weights && (
            <>
              <p className="mt-3 font-semibold">Feature weights</p>
              <div className="mt-2 space-y-2">
                {Object.entries(result.feature_weights).map(([name, value]) => (
                  <div key={name}>
                    <div className="mb-1 flex justify-between text-xs text-mist">
                      <span>{formatLabel(name)}</span>
                      <span>{(value * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-track">
                      <div className="h-2 rounded-full bg-amber" style={{ width: `${Math.min(100, value * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
