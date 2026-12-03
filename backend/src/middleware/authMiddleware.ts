import type { Request, Response, NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';

export interface AuthRequest extends Request {
    userId?: number;
}

function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not configured');
    }
    return secret;
}

export function authMiddleware(
    req: AuthRequest,
    res: Response,
    next: NextFunction
): void {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Missing authorization token' });
        return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        res.status(401).json({ error: 'Missing authorization token' });
        return;
    }

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        if (
            typeof decoded !== 'object' ||
            decoded === null ||
            typeof (decoded as JwtPayload).userId !== 'number'
        ) {
            res.status(401).json({ error: 'Invalid token' });
            return;
        }

        req.userId = (decoded as JwtPayload).userId;
        next();
    } catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}