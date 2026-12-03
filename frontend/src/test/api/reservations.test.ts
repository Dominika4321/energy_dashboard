import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    getChargers,
    getChargersForTimeinput,
    getReservations,
    createReservation,
    deleteReservation,
} from '../../api/reservation';

const mockChargers = [
    { id: 1, name: 'Charger A' },
    { id: 2, name: 'Charger B' },
];

const mockReservation = {
    id: 10,
    chargerId: 1,
    startTime: '2026-06-17T13:00:00Z',
    durationHours: 2,
};

const okResponse = (body: unknown) => ({
    ok: true,
    json: vi.fn().mockResolvedValue(body),
});

const errorResponse = (body: unknown) => ({
    ok: false,
    json: vi.fn().mockResolvedValue(body),
});

describe('reservations API', () => {
    const fetchMock = vi.fn();
    let token: string | null;

    beforeEach(() => {
        token = null;
        vi.stubGlobal('fetch', fetchMock);
        vi.stubGlobal('localStorage', {
            getItem: vi.fn((key: string) => (key === 'auth_token' ? token : null)),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    describe('getChargers', () => {
        it('calls GET /api/chargers with auth header and returns unwrapped data', async () => {
            token = 'abc123';
            fetchMock.mockResolvedValue(okResponse({ success: true, data: mockChargers }));

            const result = await getChargers();

            expect(fetchMock).toHaveBeenCalledWith('/api/chargers', {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer abc123',
                },
            });
            expect(result).toEqual(mockChargers);
        });

        it('omits Authorization header when there is no token', async () => {
            fetchMock.mockResolvedValue(okResponse({ data: mockChargers }));

            await getChargers();

            const options = fetchMock.mock.calls[0][1];
            expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
            expect(options.headers).not.toHaveProperty('Authorization');
        });

        it('throws backend "error" message when response is not ok', async () => {
            fetchMock.mockResolvedValue(errorResponse({ error: 'Unauthorized' }));

            await expect(getChargers()).rejects.toThrow('Unauthorized');
        });

        it('falls back to "message" field when "error" is missing', async () => {
            fetchMock.mockResolvedValue(errorResponse({ message: 'Service down' }));

            await expect(getChargers()).rejects.toThrow('Service down');
        });

        it('throws fallback error when response is not ok and JSON parsing fails', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
            });

            await expect(getChargers()).rejects.toThrow('Request failed');
        });
    });

    describe('getChargersForTimeinput', () => {
        it('calls GET /api/chargers/available with encoded query params', async () => {
            token = 'abc123';
            fetchMock.mockResolvedValue(okResponse({ data: mockChargers }));

            const result = await getChargersForTimeinput({
                startTime: '2026-06-17T13:00:00Z',
                durationHours: 2,
            });

            expect(fetchMock).toHaveBeenCalledWith(
                '/api/chargers/available?startTime=2026-06-17T13%3A00%3A00Z&durationHours=2',
                {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: 'Bearer abc123',
                    },
                },
            );
            expect(result).toEqual(mockChargers);
        });

        it('throws backend error when response is not ok', async () => {
            fetchMock.mockResolvedValue(errorResponse({ error: 'Invalid start time' }));

            await expect(
                getChargersForTimeinput({ startTime: 'bad', durationHours: 1 }),
            ).rejects.toThrow('Invalid start time');
        });
    });

    describe('getReservations', () => {
        it('calls GET /api/reservations with the token passed as argument', async () => {
            fetchMock.mockResolvedValue(okResponse({ data: [mockReservation] }));

            const result = await getReservations('my-token');

            expect(fetchMock).toHaveBeenCalledWith('/api/reservations', {
                headers: { Authorization: 'Bearer my-token' },
            });
            expect(result).toEqual([mockReservation]);
        });

        it('throws backend error when response is not ok', async () => {
            fetchMock.mockResolvedValue(errorResponse({ error: 'Token expired' }));

            await expect(getReservations('old-token')).rejects.toThrow('Token expired');
        });
    });

    describe('createReservation', () => {
        const input = { chargerId: 1, startTime: '2026-06-17T13:00:00Z', durationHours: 2 };

        it('sends POST with JSON body and returns created reservation', async () => {
            token = 'abc123';
            fetchMock.mockResolvedValue(okResponse({ success: true, data: mockReservation }));

            const result = await createReservation(input);

            expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/reservations$/), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer abc123',
                },
                body: JSON.stringify(input),
            });
            expect(result).toEqual(mockReservation);
        });

        it('throws backend error when response is not ok', async () => {
            fetchMock.mockResolvedValue(
                errorResponse({ success: false, error: 'Charger already reserved' }),
            );

            await expect(createReservation(input)).rejects.toThrow('Charger already reserved');
        });

        it('throws when response is ok but success is false', async () => {
            fetchMock.mockResolvedValue(okResponse({ success: false, error: 'Validation failed' }));

            await expect(createReservation(input)).rejects.toThrow('Validation failed');
        });

        it('throws fallback error when backend gives no error message', async () => {
            fetchMock.mockResolvedValue(errorResponse({}));

            await expect(createReservation(input)).rejects.toThrow('Failed to create reservation');
        });
    });

    describe('deleteReservation', () => {
        it('sends DELETE to /reservations/:id and returns deleted reservation', async () => {
            token = 'abc123';
            fetchMock.mockResolvedValue(okResponse({ success: true, data: mockReservation }));

            const result = await deleteReservation(10);

            expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/reservations\/10$/), {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer abc123',
                },
            });
            expect(result).toEqual(mockReservation);
        });

        it('throws backend error when response is not ok', async () => {
            fetchMock.mockResolvedValue(errorResponse({ error: 'Reservation not found' }));

            await expect(deleteReservation(999)).rejects.toThrow('Reservation not found');
        });

        it('throws fallback error when backend gives no error message', async () => {
            fetchMock.mockResolvedValue(errorResponse({}));

            await expect(deleteReservation(1)).rejects.toThrow('Failed to delete reservation');
        });
    });
});