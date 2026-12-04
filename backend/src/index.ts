import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import 'dotenv/config';
import authRoutes from './routes/auth.routes.js';
import energyRoutes from './routes/energy.routes.js';
import reservationRoutes from './routes/reservation.routes.js';

export const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api', energyRoutes);
app.use('/api', reservationRoutes);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
            ? (err as { status: number }).status
            : 500;
    if (status === 500) {
        console.error(err);
    }
    const message =
        status === 500
            ? 'Internal Server Error'
            : err instanceof Error
                ? err.message
                : 'Internal Server Error';

    res.status(status).json({ error: message });
});

if (!process.env.VERCEL) {
    const port = Number(process.env.PORT ?? 3001);
    app.listen(port, () => {
        console.log(`Backend running on http://localhost:${port}`);
    });
}

export default app;