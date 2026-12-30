import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { formatLabel } from "../utils/labels";

export default function AdminDirectory() {
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api
      .get("/admin/customers")
      .then((response) => setCustomers(response.data))
      .catch(() => undefined);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return customers;
    return customers.filter((customer) => {
      const haystack = [
        customer.name,
        customer.email,
        customer.phone,
        ...customer.vehicles.flatMap((vehicle) => [vehicle.make, vehicle.model, vehicle.license_plate]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [customers, query]);

  const vehicleCount = customers.reduce((total, customer) => total + customer.vehicles.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-amber">Admin directory</p>
          <h1 className="font-display text-4xl text-fg">Customers and vehicles</h1>
        </div>
        <div className="flex gap-3">
          <div className="card px-4 py-3">
            <p className="text-xs text-mist">Customers</p>
            <p className="font-display text-2xl text-fg">{customers.length}</p>
          </div>
          <div className="card px-4 py-3">
            <p className="text-xs text-mist">Vehicles</p>
            <p className="font-display text-2xl text-fg">{vehicleCount}</p>
          </div>
        </div>
      </div>

      <section className="card p-5">
        <input
          className="input max-w-md"
          placeholder="Search name, email, plate, make, or model"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <div className="mt-5 space-y-4">
          {filtered.length === 0 && <p className="text-sm text-mist">No matching customers or vehicles.</p>}
          {filtered.map((customer) => (
            <article key={customer.id} className="overflow-hidden rounded-2xl border border-line">
              <div className="flex flex-wrap items-start justify-between gap-3 bg-canvas px-4 py-3">
                <div>
                  <p className="font-semibold text-fg">{customer.name}</p>
                  <p className="text-sm text-mist">{customer.email}</p>
                  <a
                    href={`/admin/user/${customer.id}/history`}
                    className="text-amber underline text-xs mt-1 inline-block"
                  >
                    View Service History
                  </a>
                </div>
                <p className="text-sm text-mist">{customer.phone || "No phone on file"}</p>
              </div>
              {customer.vehicles.length === 0 ? (
                <p className="px-4 py-3 text-sm text-mist">No vehicles registered.</p>
              ) : (
                <div className="overflow-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-mist">
                      <tr>
                        <th className="px-4 py-2 font-medium">Vehicle</th>
                        <th className="px-4 py-2 font-medium">Plate</th>
                        <th className="px-4 py-2 font-medium">Year</th>
                        <th className="px-4 py-2 font-medium">Mileage</th>
                        <th className="px-4 py-2 font-medium">Driving</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customer.vehicles.map((vehicle) => (
                        <tr key={vehicle.id} className="border-t border-line">
                          <td className="px-4 py-3 font-medium text-fg">
                            {vehicle.make} {vehicle.model}
                          </td>
                          <td className="px-4 py-3 text-fg">{vehicle.license_plate}</td>
                          <td className="px-4 py-3 text-mist">{vehicle.year}</td>
                          <td className="px-4 py-3 text-mist">{vehicle.current_mileage_km.toLocaleString()} km</td>
                          <td className="px-4 py-3 capitalize text-mist">{formatLabel(vehicle.driving_habit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
