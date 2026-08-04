import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import type { LatLngExpression } from "leaflet";

type Props = {
  center: LatLngExpression;
  zoom?: number;
  className?: string;
};

export default function LeafletMapInner({
  center,
  zoom = 12,
  className = "h-64 w-full rounded-2xl",
}: Props) {
  return (
    <MapContainer center={center} zoom={zoom} className={className}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={center}>
        <Popup>Farm location</Popup>
      </Marker>
    </MapContainer>
  );
}
