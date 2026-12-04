import { db } from '../prisma/db.js';
import { createHttpError } from '../errors.js';
import { MIN_HOURS, MAX_HOURS } from '../constants.js';

const HOUR_MS = 60 * 60 * 1000;

function overlaps(
    reservation: { startTime: Date | string; endTime: Date | string },
    start: Date,
    end: Date,
): boolean {
    return new Date(reservation.startTime) < end && new Date(reservation.endTime) > start;
}

function parseStartTime(value: string): Date {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
        throw createHttpError(400, 'Invalid start date format');
    }
    return date;
}

function assertValidDuration(hours: number): void {
    if (!Number.isInteger(hours) || hours < MIN_HOURS || hours > MAX_HOURS) {
        throw createHttpError(
            400,
            `Reservation must be between ${MIN_HOURS} and ${MAX_HOURS} full hours`,
        );
    }
}

export async function getChargers() {
    return db.orm.public.Charger.all();
}

export async function getAvailableChargers(input: {
    startTime: string;
    durationHours: number;
}) {
    const startTime = parseStartTime(input.startTime);
    assertValidDuration(input.durationHours);
    const endTime = new Date(startTime.getTime() + input.durationHours * HOUR_MS);

    const [chargers, reservations] = await Promise.all([
        db.orm.public.Charger.all(),
        db.orm.public.Reservation.all(),
    ]);

    const busyChargerIds = new Set(
        reservations
            .filter((res) => overlaps(res, startTime, endTime))
            .map((res) => res.chargerId),
    );

    return chargers.filter((charger) => !busyChargerIds.has(charger.id));
}

export async function getUserReservations(userId: number) {
    const [reservations, chargers] = await Promise.all([
        db.orm.public.Reservation.where({ userId }).all(),
        db.orm.public.Charger.all(),
    ]);

    const chargerMap = new Map(chargers.map((c) => [c.id, c]));

    return reservations
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
        .map((reservation) => {
            const charger = chargerMap.get(reservation.chargerId);
            return {
                ...reservation,
                chargerName: charger?.name ?? `Charger #${reservation.chargerId}`,
                chargerLocation: charger?.location ?? 'Unknown location',
            };
        });
}

export async function createReservation(input: {
    userId: number;
    chargerId: number;
    startTime: string;
    durationHours: number;
}) {
    const startTime = parseStartTime(input.startTime);
    if (startTime < new Date()) {
        throw createHttpError(400, 'Cannot create a reservation in the past');
    }

    assertValidDuration(input.durationHours);
    const endTime = new Date(startTime.getTime() + input.durationHours * HOUR_MS);

    const user = await db.orm.public.User.where({ id: input.userId }).first();
    if (!user) {
        throw createHttpError(404, 'User not found');
    }

    const charger = await db.orm.public.Charger.where({ id: input.chargerId }).first();
    if (!charger) {
        throw createHttpError(404, 'Charger not found');
    }

    const chargerReservations = await db.orm.public.Reservation
        .where({ chargerId: input.chargerId })
        .all();

    if (chargerReservations.some((res) => overlaps(res, startTime, endTime))) {
        throw createHttpError(409, 'Charger is already reserved in this time slot');
    }

    const reservation = await db.orm.public.Reservation.create({
        startTime,
        endTime,
        userId: input.userId,
        chargerId: input.chargerId,
    });

    return {
        ...reservation,
        chargerName: charger.name,
        chargerLocation: charger.location,
    };
}

export async function removeReservation(reservationId: number, userId: number) {
    const reservation = await db.orm.public.Reservation
        .where({ id: reservationId, userId })
        .first();

    if (!reservation) {
        throw createHttpError(404, 'Reservation not found');
    }

    await db.orm.public.Reservation
        .where({ id: reservationId, userId })
        .delete();

    return { id: reservationId };
}