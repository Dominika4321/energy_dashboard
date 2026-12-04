import { Router } from 'express';
import { z } from 'zod';
import {
    getGenerationSummary,
    getOptimalChargingWindow,
} from '../services/energyData.service.js';

const router = Router();

const optimalTimeQuerySchema = z.object({
    hours: z.coerce.number().int().min(1).max(6),
});

router.get('/generation', async (_req, res) => {
    const data = await getGenerationSummary();
    res.json({ success: true, data });
});

router.get('/optimaltime', async (req, res) => {
    const parsed = optimalTimeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: 'hours must be a number between 1 and 6',
        });
        return;
    }

    const data = await getOptimalChargingWindow(parsed.data.hours);
    res.json({ success: true, data });
});

export default router;
