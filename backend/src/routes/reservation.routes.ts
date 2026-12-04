import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthRequest } from '../middleware/authMiddleware.js';
import {
    createReservation,
    getAvailableChargers,
    getChargers,
    getUserReservations,
    removeReservation,
} from '../services/reservation.service.js';
import { MIN_HOURS, MAX_HOURS } from '../constants.js';

const router = Router();

const availableChargersQuerySchema = z.object({
    startTime: z.string().min(1),
    durationHours: z.coerce.number().int().min(MIN_HOURS).max(MAX_HOURS),
});

const createReservationSchema = z.object({
    chargerId: z.number().int().positive(),
    startTime: z.string().min(1),
    durationHours: z.number().int().min(MIN_HOURS).max(MAX_HOURS),
});

router.get('/chargers', async (_req, res) => {
    const chargers = await getChargers();
    res.json({ success: true, data: chargers });
});

router.get('/chargers/available', async (req, res) => {
    const parsed = availableChargersQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid query parameters',
        });
        return;
    }

    const chargers = await getAvailableChargers(parsed.data);
    res.json({ success: true, data: chargers });
});

router.get('/reservations', authMiddleware, async (req: AuthRequest, res) => {
    const reservations = await getUserReservations(req.userId!);
    res.json({ success: true, data: reservations });
});

router.post('/reservations', authMiddleware, async (req: AuthRequest, res) => {
    const parsed = createReservationSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid reservation data',
        });
        return;
    }

    const reservation = await createReservation({
        userId: req.userId!,
        chargerId: parsed.data.chargerId,
        startTime: parsed.data.startTime,
        durationHours: parsed.data.durationHours,
    });

    res.status(201).json({ success: true, data: reservation });
});

router.delete('/reservations/:id', authMiddleware, async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid reservation ID' });
        return;
    }

    const removed = await removeReservation(id, req.userId!);
    res.json({ success: true, data: removed });
});

export default router;