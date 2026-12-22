import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";

const icon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 12);
  }, [lat, lng, map]);
  return null;
}

export default function ServiceMap({ origin, centers, selectedId, onSelect }) {
  return (
    <div className="h-[360px] overflow-hidden rounded-2xl border border-line">
      <MapContainer center={[origin.lat, origin.lng]} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter lat={origin.lat} lng={origin.lng} />
        <Marker position={[origin.lat, origin.lng]} icon={icon}>
          <Popup>Your location</Popup>
        </Marker>
        {centers.map((center) => (
          <Marker
            key={center.id}
            position={[center.latitude, center.longitude]}
            icon={icon}
            eventHandlers={{ click: () => onSelect?.(center) }}
          >
            <Popup>
              <strong>{center.name}</strong>
              <br />
              {center.distance_km} km · {center.available_slots_today} slots left today
              {selectedId === center.id ? " · selected" : ""}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
