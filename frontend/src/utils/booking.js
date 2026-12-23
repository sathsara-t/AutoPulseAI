export function localISODate(value = new Date()) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function bookingServices(booking) {
  if (booking?.packages?.length) return booking.packages;
  return booking?.package ? [booking.package] : [];
}

export function bookingServiceNames(booking) {
  const names = bookingServices(booking).map((item) => item.name);
  return names.length ? names.join(", ") : "Service";
}

export function apiErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || item.message || JSON.stringify(item)).join(" ");
  }
  return fallback;
}
