export function missingFieldMessage(fields) {
  const missing = fields.find((field) => {
    if (Array.isArray(field.value)) return field.value.length === 0;
    return String(field.value ?? "").trim() === "";
  });
  return missing ? `Please fill in ${missing.label}.` : "";
}
