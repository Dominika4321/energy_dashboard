import { useState } from 'react';
import { fetchOptimalWindow } from '../api/energy';
import { getChargersForTimeinput } from '../api/reservation';
import type { OptimalWindowResponse } from '../types/energy.routes';
import type { Charger } from '../types/reservation';

const MIN_HOURS = 1;
const MAX_HOURS = 6;

interface ChargingFormProps {
    onSelectCharger: (data: {
        chargerId: number;
        startTime: string;
        numHours: number;
    }) => void;
}

export function ChargingForm({ onSelectCharger }: ChargingFormProps) {
    const [hours, setHours] = useState<number>(MIN_HOURS);
    const [result, setResult] = useState<OptimalWindowResponse['data'] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [availableChargers, setAvailableChargers] = useState<Charger[]>([]);

    const handleSubmit = async () => {
        setLoading(true);
        setError(null);
        setAvailableChargers([]);

        try {
            const response = await fetchOptimalWindow(hours);
            if (!response.success || !response.data) {
                setError('Failed to fetch optimal window.');
                return;
            }

            setResult(response.data);
            const chargers = await getChargersForTimeinput({
                startTime: response.data.from,
                durationHours: hours,
            });
            setAvailableChargers(chargers);
        } catch {
            setError('Failed to fetch optimal window or available chargers.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-5">
            <h2 className="heading-md mb-4">Optimal Charging Window</h2>

            <div className="flex flex-wrap items-center gap-3">
                <label className="form-label mb-0 flex items-center gap-2">
                    Charging duration (hours):
                    <input
                        type="number"
                        min={MIN_HOURS}
                        max={MAX_HOURS}
                        value={hours}
                        onChange={(e) => setHours(Number(e.target.value))}
                        className="input-field w-16"
                    />
                </label>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="btn-primary py-2.5"
                >
                    {loading ? 'Searching...' : 'Find best time'}
                </button>
            </div>

            {error && <div className="alert-error mt-4">{error}</div>}

            {result && (
                <div className="card-subtle mt-5 space-y-2 text-sm">
                    <p>
                        <strong>Start:</strong> {new Date(result.from).toLocaleString()}
                    </p>
                    <p>
                        <strong>End:</strong> {new Date(result.to).toLocaleString()}
                    </p>
                    <p>
                        <strong>Avg clean energy:</strong>{' '}
                        <span className="badge-green">{result.cleanEnergyAvg}%</span>
                    </p>
                    <p className="pt-2">
                        <strong>Available chargers for this time:</strong>
                    </p>
                    {availableChargers.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                            {availableChargers.map((charger) => (
                                <li
                                    key={charger.id}
                                    className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700 dark:text-emerald-100"
                                >
                                    <span>
                                        <strong>{charger.name}</strong> —{' '}
                                        <span className="text-muted">{charger.location}</span>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onSelectCharger({
                                                chargerId: charger.id,
                                                startTime: result.from,
                                                numHours: hours,
                                            })
                                        }
                                        disabled={loading}
                                        className="btn-primary px-3 py-1.5 text-xs"
                                    >
                                        Book
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-muted mt-2">No chargers available.</p>
                    )}
                </div>
            )}
        </div>
    );
}