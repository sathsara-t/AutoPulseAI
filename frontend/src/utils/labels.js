const LABELS = {
  booked: "Booked",
  checked_in: "Checked in",
  in_progress: "In progress",
  quality_check: "Quality check",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
  ml_rule_fallback: "ML rule fallback",
  hybrid_gemini: "Hybrid Gemini",
  hybrid_ollama: "Hybrid Ollama",
  fallback: "Fallback",
  gemini: "Gemini",
  ollama: "Ollama",
  vehicle_age: "Vehicle age",
  current_mileage_km: "Current mileage (km)",
  km_since_last_service: "Km since last service",
  months_since_last_service: "Months since last service",
  driving_habit: "Driving habit",
  driving_habit_code: "Driving habit",
  service_history_notes: "Service history notes",
  last_service_date: "Last service date",
  make: "Make",
  model: "Model",
  year: "Year",
};

export function formatLabel(value) {
  if (value == null || value === "") return "";
  const key = String(value);
  if (LABELS[key]) return LABELS[key];
  return key.replaceAll("_", " ");
}
