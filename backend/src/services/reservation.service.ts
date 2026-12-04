import { db } from '../prisma/db.js';

function createHttpError(status: number, message: string): Error & { status: number } {
    return Object.assign(new Error(message), { status });
}

export async function getChargers() {
    return db.orm.public.Charger.all();
}

export async function getAvailableChargers(input: {
    startTime: string;
    durationHours: number;
}) {
    const startTime = new Date(input.startTime);
    if (isNaN(startTime.getTime())) {
        throw createHttpError(400, 'Invalid start date format');
    }

    if (!Number.isInteger(input.durationHours) || input.durationHours < 1 || input.durationHours > 6) {
        throw createHttpError(400, 'Reservation must be between 1 and 6 full hours');
    }

    const endTime = new Date(startTime.getTime() + input.durationHours * 60 * 60 * 1000);

    const [chargers, reservations] = await Promise.all([
        db.orm.public.Charger.all(),
        db.orm.public.Reservation.all(),
    ]);

    const busyChargerIds = new Set(
        reservations
            .filter((res) => new Date(res.startTime) < endTime && new Date(res.endTime) > startTime)
            .map((res) => res.chargerId)
    );

    return chargers.filter((charger) => !busyChargerIds.has(charger.id));
}

export async function getChargersForTime(start: string, durationHours: number) {
    const startTime = new Date(start);
    const endTime = new Date(startTime.getTime() + durationHours * 60 * 60 * 1000);
    const reservations = await db.orm.public.Reservation.all();
    const chargers = await db.orm.public.Charger.all();
    const busyChargers = new Set(
        reservations
            .filter((res) => new Date(res.startTime) < endTime && new Date(res.endTime) > startTime)
            .map((res) => res.chargerId)
    );
    return chargers.filter((charger) => !busyChargers.has(charger.id));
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
    const startTime = new Date(input.startTime);
    if (isNaN(startTime.getTime())) {
        throw createHttpError(400, 'Invalid start date format');
    }

    if (startTime < new Date()) {
        throw createHttpError(400, 'Cannot create a reservation in the past');
    }

    if (!Number.isInteger(input.durationHours) || input.durationHours < 1 || input.durationHours > 6) {
        throw createHttpError(400, 'Reservation must be between 1 and 6 full hours');
    }

    const endTime = new Date(startTime.getTime() + input.durationHours * 60 * 60 * 1000);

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

    const hasConflict = chargerReservations.some(
        (res) => new Date(res.startTime) < endTime && new Date(res.endTime) > startTime
    );

    if (hasConflict) {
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
