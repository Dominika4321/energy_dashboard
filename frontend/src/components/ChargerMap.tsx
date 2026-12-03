import {useEffect, useState} from 'react';
import {getChargers} from "../api/reservation.ts";
import type {Charger} from "../types/reservation.ts";
import {MapContainer, Marker, Popup, TileLayer} from "react-leaflet";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});
interface ChargersMapProps {
    onBookCharger?: (charger: Charger) => void;
}

export function ChargerMap({ onBookCharger }: ChargersMapProps) {
    const [chargers, setChargers] = useState<Charger[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getChargers()
            .then(setChargers)
            .catch(() => setChargers([]))
            .finally(() => setLoading(false));
    }, [])
    if (loading) {
        return <p className="text-sm text-slate-500">Loading map...</p>;
    }
    const center: [number, number] =
        chargers.length > 0 ? [chargers[0].lat, chargers[0].lon] : [51.51, -0.12];
    return (
        <div style={{ padding: '20px' }}>
            <h2 className="heading-md">
                Available chargers in London
            </h2>
            <div className="h-96 w-full overflow-hidden rounded-xl border border-slate-200">
                <MapContainer center={center} zoom={12} className="h-full w-full">
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {chargers.map((charger) => (
                        <Marker key={charger.id} position={[charger.lat, charger.lon]}>
                            <Popup>
                                <div className="space-y-1 text-sm">
                                    <p className="font-semibold text-slate-900">{charger.name}</p>
                                    <p className="text-xs text-slate-600">{charger.location}</p>
                                    {onBookCharger && (
                                        <button
                                            type="button"
                                            onClick={() => onBookCharger(charger)}
                                            className="mt-2 rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                                        >
                                            Book this charger
                                        </button>
                                    )}
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>
            </div>

        </div>
    );
}