import type {Charger, Reservation} from '../types/reservation';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

function getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

async function requestJson<T>(
    url: string,
    options: RequestInit = {},
): Promise<T> {
    const response = await fetch(url, options)
    const json = await response.json().catch(() => null)

    if (!response.ok) {
        throw new Error(json?.error || json?.message || 'Request failed')
    }

    return json.data as T
}

export function getChargers(): Promise<Charger[]> {
    return requestJson<Charger[]>('/api/chargers', {
        headers: getAuthHeaders(),
    })
}
export function getChargersForTimeinput(input: { startTime: string; durationHours: number }): Promise<Charger[]> {
    const params = new URLSearchParams({
        startTime: input.startTime,
        durationHours: String(input.durationHours),
    });

    return requestJson<Charger[]>(`/api/chargers/available?${params.toString()}`, {
        headers: getAuthHeaders(),
    });
}
export function getReservations(token: string): Promise<Reservation[]> {
    return requestJson<Reservation[]>('/api/reservations', {
        headers: { Authorization: `Bearer ${token}` },
    })
}

export async function createReservation(
    input: { chargerId: number; startTime: string; durationHours: number }): Promise<Reservation> {
    const res = await fetch(`${API_URL}/reservations`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to create reservation');
    }
    return json.data;
}

export async function deleteReservation(id: number): Promise<Reservation> {
    const res = await fetch(`${API_URL}/reservations/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to delete reservation');
    }
    return json.data;
}