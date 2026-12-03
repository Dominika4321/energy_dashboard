import {useState, type FormEvent, useEffect} from 'react'
import {createReservation} from "../api/reservation.ts";
import type {Charger, Reservation} from "../types/reservation.ts";
import {getChargers} from "../api/reservation.ts";

interface ReservationFormProps {
    token: string;
    initialData?: {
        chargerId: number;
        startTime: string;
        numHours: number;
    } | null;
    onCreated: (data: Reservation) => void;
}
function getMinDateTimeLocal(): string {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
}

export function ReservationForm({token, initialData,  onCreated}: ReservationFormProps) {
    const [from, setFrom] = useState('')
    const [selectedCharger, setSelectedCharger] = useState<Charger | null>(null)
    const [chargers, setChargers] = useState<Charger[]>([])
    const [numHours, setNumHours] = useState('1')
    const [isOpen,setIsOpen] = useState<boolean>(false)
    const [error, setError] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    useEffect(() => {
        let active = true
        getChargers()
            .then((data) => {
                if (active) setChargers(data)
            })
            .catch((err) => {
                if (active) {
                    setError(err instanceof Error ? err.message : 'Failed to load chargers')
                }
            })

        return () => {
            active = false
        }
    }, [token])

    useEffect(() => {
        if (!initialData) return

        const date = new Date(initialData.startTime)
        const localIso = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)

        setFrom(localIso)
        setNumHours(String(initialData.numHours))

        const found = chargers.find((c) => c.id === initialData.chargerId)
        if (found) setSelectedCharger(found)
    }, [initialData, chargers])

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (!selectedCharger) {
            setError('Please select a charger')
            return
        }

        setError(null)
        setLoading(true)

        try {
            const result = await createReservation({
                chargerId: selectedCharger.id,
                startTime: new Date(from).toISOString(),
                durationHours: Number(numHours),
            })
            onCreated(result)
            setSuccessMessage("Reservation created successfully.")
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error')
        } finally {
            setLoading(false)
        }
    }

    return (
            <form onSubmit={handleSubmit} className="space-y-8">
                <h2 className="heading-md">
                    Book a charger
                </h2>
                <button type="button" onClick={() => setIsOpen((prev) => !prev)}
                        className="btn-primary w-full py-2.5">
                    {selectedCharger ? selectedCharger.name : "Available chargers"}
                </button>

                {isOpen && (
                    <ul
                        role="listbox"
                        className="mt-1 max-h-60 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg dark:border-emerald-800 dark:bg-emerald-950"
                    >
                        {chargers.length === 0 ? (
                            <li className="text-muted px-3 py-2">
                                No chargers available
                            </li>
                        ) : (
                            chargers.map((option) => (
                                <li key={option.id}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedCharger(option)
                                            setIsOpen(false)
                                        }}
                                        className="w-full px-3 py-2 text-left text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900"
                                    >
                                        <strong className="block text-slate-900 dark:text-emerald-50">
                                            {option.name}
                                        </strong>
                                        <span className="text-muted text-xs">
                        Location: {option.location}
                      </span>
                                    </button>
                                </li>
                            ))
                        )}
                    </ul>
                )}



                <div>
                    <label
                        htmlFor="startTime"
                        className="form-label"
                    >
                        Start time
                    </label>
                    <input
                        id="startTime"
                        type="datetime-local"
                        required
                        min={getMinDateTimeLocal()}
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        className="input-field"
                    />
                </div>

                <div>
                    <label
                        htmlFor="duration"
                        className="form-label"
                    >
                        Duration
                    </label>
                    <select
                        id="duration"
                        value={numHours}
                        onChange={(e) => {
                            setNumHours(e.target.value);
                        }}
                        className="input-field"
                    >
                        {[1, 2, 3, 4, 5, 6].map((h) => (
                            <option key={h} value={h}>
                                {h} {h === 1 ? 'hour' : 'hours'}
                            </option>
                        ))}
                    </select>
                </div>


                {error && (
                    <div className="alert-error">
                        {error}
                    </div>
                )}
                {successMessage && (
                    <div className="alert-success">
                        {successMessage}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full py-2.5"
                >
                    {loading ? 'Creating...' : 'Create Reservation'}
                </button>
            </form>
    )
}