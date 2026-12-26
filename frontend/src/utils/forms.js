export const MIN_VEHICLE_YEAR = 1980;
export const PLATE_MAX_LENGTH = 12;

const PROVINCES = "WP|CP|SP|NP|EP|NC|NW|SG|UP";
const PLATE_PATTERN = new RegExp(`^((?:${PROVINCES})?)([A-Z]{2,3}|\\d{2,3})(\\d{4})$`);

export function missingFieldMessage(fields) {
  const missing = fields.find((field) => {
    if (Array.isArray(field.value)) return field.value.length === 0;
    return String(field.value ?? "").trim() === "";
  });
  return missing ? `Please fill in ${missing.label}.` : "";
}

export function currentVehicleYear(now = new Date()) {
  return now.getFullYear();
}

function isoDate(now) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function canonicalSriLankanPlate(value) {
  const compact = String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]/g, "");
  if (!compact || compact.length > PLATE_MAX_LENGTH) return "";
  const match = compact.match(PLATE_PATTERN);
  if (!match) return "";
  const [, province, series, number] = match;
  const body = `${series}-${number}`;
  return province ? `${province} ${body}` : body;
}

function wholeNumber(value) {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  const text = String(value ?? "").trim();
  if (!/^-?\d+$/.test(text)) return null;
  return Number(text);
}

export function vehicleFormError(form, now = new Date()) {
  const missing = missingFieldMessage([
    { label: "make", value: form.make },
    { label: "model", value: form.model },
    { label: "license plate", value: form.license_plate },
    { label: "year", value: form.year },
    { label: "current mileage", value: form.current_mileage_km },
    { label: "driving habit", value: form.driving_habit },
  ]);
  if (missing) return missing;

  const year = wholeNumber(form.year);
  const maxYear = currentVehicleYear(now);
  if (year === null || year < MIN_VEHICLE_YEAR || year > maxYear) {
    return `Year must be between ${MIN_VEHICLE_YEAR} and ${maxYear}.`;
  }

  if (!canonicalSriLankanPlate(form.license_plate)) {
    return "Enter a Sri Lankan license plate, such as WP CAB-1234 or 253-1234.";
  }

  const mileage = wholeNumber(form.current_mileage_km);
  if (mileage === null || mileage < 0) {
    return "Current mileage must be a whole number of kilometres, 0 or more.";
  }

  if (form.last_service_date && form.last_service_date > isoDate(now)) {
    return "Last service date cannot be in the future.";
  }

  if (String(form.last_service_mileage_km ?? "").trim() !== "") {
    const lastKm = wholeNumber(form.last_service_mileage_km);
    if (lastKm === null || lastKm < 0) {
      return "Last service km cannot be negative.";
    }
    if (lastKm > mileage) {
      return "Last service km cannot be greater than the current mileage.";
    }
  }

  return "";
}
