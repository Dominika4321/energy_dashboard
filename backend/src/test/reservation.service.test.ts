import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createReservation, removeReservation } from '../services/reservation.service';

const mockUserFirst = vi.fn();
const mockChargerFirst = vi.fn();
const mockReservationAll = vi.fn();
const mockReservationFirst = vi.fn();
const mockReservationDelete = vi.fn();
const mockReservationCreate = vi.fn();

vi.mock('../prisma/db', () => ({
    db: {
        orm: {
            public: {
                User: {
                    where: () => ({ first: mockUserFirst }),
                },
                Charger: {
                    where: () => ({ first: mockChargerFirst }),
                },
                Reservation: {
                    where: () => ({
                        all: mockReservationAll,
                        first: mockReservationFirst,
                        delete: mockReservationDelete,
                    }),
                    create: (...args: unknown[]) => mockReservationCreate(...args),
                },
            },
        },
    },
}));

describe('reservation.service', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUserFirst.mockResolvedValue({ id: 1, email: 'test@example.com' });
        mockChargerFirst.mockResolvedValue({
            id: 1,
            name: 'Charger A1',
            location: 'London',
        });
    });

    it('rejects reservations in the past', async () => {
        const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();

        await expect(
            createReservation({
                userId: 1,
                chargerId: 1,
                startTime: past,
                durationHours: 2,
            })
        ).rejects.toThrow('Cannot create a reservation in the past');
    });

    it('rejects reservations outside 1 to 6 full hours', async () => {
        const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();

        await expect(
            createReservation({
                userId: 1,
                chargerId: 1,
                startTime: future,
                durationHours: 7,
            })
        ).rejects.toThrow('Reservation must be between 1 and 6 full hours');
    });

    it('rejects overlapping reservations on the same charger', async () => {
        const start = new Date(Date.now() + 2 * 60 * 60 * 1000);
        const existingEnd = new Date(start.getTime() + 2 * 60 * 60 * 1000);

        mockReservationAll.mockResolvedValue([
            {
                id: 10,
                chargerId: 1,
                userId: 2,
                startTime: start,
                endTime: existingEnd,
            },
        ]);

        await expect(
            createReservation({
                userId: 1,
                chargerId: 1,
                startTime: new Date(start.getTime() + 30 * 60 * 1000).toISOString(),
                durationHours: 2,
            })
        ).rejects.toThrow('Charger is already reserved in this time slot');
    });

    it('creates a reservation when slot is available', async () => {
        const start = new Date(Date.now() + 3 * 60 * 60 * 1000);
        const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

        mockReservationAll.mockResolvedValue([]);
        mockReservationCreate.mockResolvedValue({
            id: 42,
            chargerId: 1,
            userId: 1,
            startTime: start,
            endTime: end,
        });

        const result = await createReservation({
            userId: 1,
            chargerId: 1,
            startTime: start.toISOString(),
            durationHours: 2,
        });

        expect(result.id).toBe(42);
        expect(result.chargerName).toBe('Charger A1');
        expect(mockReservationCreate).toHaveBeenCalledTimes(1);
    });

    it('throws when cancelling a missing reservation', async () => {
        mockReservationFirst.mockResolvedValue(null);

        await expect(removeReservation(999, 1)).rejects.toThrow(
            'Reservation not found'
        );
    });
});
